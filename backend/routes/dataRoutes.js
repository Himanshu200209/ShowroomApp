
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Bill = require('../models/Bill');
const Purchase = require('../models/Purchase');
const Credit = require('../models/Credit'); // Assuming a credit model might be needed

// @route   GET api/data
// @desc    Get all user data (profile, bills, purchases, credits)
// @access  Private
router.get('/data', auth, async (req, res) => {
    try {
        const bills = await Bill.find({ user: req.user.id }).sort({ date: -1 });
        const purchases = await Purchase.find({ user: req.user.id }).sort({ date: -1 });
        
        // Consolidate credits from bills
        const allBills = await Bill.find({ user: req.user.id });
        const credits = {};
        allBills.forEach(bill => {
            if (bill.mobileNumber) {
                const currentCredit = credits[bill.mobileNumber] || 0;
                credits[bill.mobileNumber] = currentCredit - bill.creditApplied + bill.creditGenerated;
            }
        });

        // Remove entries with zero or negligible credit
        for (const mobile in credits) {
            if (credits[mobile] <= 0.001) {
                delete credits[mobile];
            }
        }

        res.json({
            profile: {
                companyName: req.user.companyName,
                gstNumber: req.user.gstNumber,
                lastCustomInvNo: req.user.lastCustomInvNo,
            },
            bills,
            purchases,
            credits,
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST api/profile
// @desc    Create or update user profile
// @access  Private
router.post('/profile', auth, async (req, res) => {
    const { companyName } = req.body;
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }
        user.companyName = companyName;
        await user.save();
        res.json({ companyName: user.companyName });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST api/bills
// @desc    Create a new bill
// @access  Private
router.post('/bills', auth, async (req, res) => {
    const billData = req.body;

    try {
        const billTotal = billData.items.reduce((sum, item) => sum + item.netValue * item.quantity, 0);
        const finalPayable = billTotal - billData.creditApplied;
        const creditGenerated = finalPayable < 0 ? -finalPayable : 0;
        
        const newBill = new Bill({
            ...billData,
            creditGenerated,
            user: req.user.id,
        });

        const savedBill = await newBill.save();
        
        if (billData.useCustomBillNumber && billData.customInvoiceNumber) {
            req.user.lastCustomInvNo = billData.customInvoiceNumber;
            await req.user.save();
        }

        res.status(201).json(savedBill);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/bills/:id
// @desc    Update a bill
// @access  Private
router.put('/bills/:id', auth, async (req, res) => {
    try {
        let bill = await Bill.findById(req.params.id);
        if (!bill) return res.status(404).json({ msg: 'Bill not found' });
        if (bill.user.toString() !== req.user.id) return res.status(401).json({ msg: 'User not authorized' });
        
        const billData = req.body;
        const billTotal = billData.items.reduce((sum, item) => sum + item.netValue * item.quantity, 0);
        const finalPayable = billTotal - billData.creditApplied;
        const creditGenerated = finalPayable < 0 ? -finalPayable : 0;
        
        const updatedBillData = { ...billData, creditGenerated };

        bill = await Bill.findByIdAndUpdate(req.params.id, { $set: updatedBillData }, { new: true });
        
        if (billData.useCustomBillNumber && billData.customInvoiceNumber) {
            req.user.lastCustomInvNo = billData.customInvoiceNumber;
            await req.user.save();
        }

        res.json(bill);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});


// @route   DELETE api/bills/:id
// @desc    Delete a bill
// @access  Private
router.delete('/bills/:id', auth, async (req, res) => {
    try {
        const bill = await Bill.findById(req.params.id);
        if (!bill) return res.status(404).json({ msg: 'Bill not found' });
        if (bill.user.toString() !== req.user.id) return res.status(401).json({ msg: 'User not authorized' });

        await Bill.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Bill removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});


// @route   POST api/purchases
// @desc    Create a new purchase record
// @access  Private
router.post('/purchases', auth, async (req, res) => {
    try {
        const newPurchase = new Purchase({
            ...req.body,
            user: req.user.id,
        });
        const purchase = await newPurchase.save();
        res.status(201).json(purchase);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});


// @route   POST api/import
// @desc    Import data from backup
// @access  Private
router.post('/import', auth, async (req, res) => {
    const { bills, purchases } = req.body;
    const userId = req.user.id;

    try {
        // Clear existing data
        await Bill.deleteMany({ user: userId });
        await Purchase.deleteMany({ user: userId });

        // Insert new data
        if (bills && bills.length > 0) {
            const billsToInsert = bills.map(b => ({ ...b, user: userId, _id: b.id })); // use existing id
             // Use insertMany for bulk operations
            await Bill.insertMany(billsToInsert.map(({id, ...rest}) => ({_id: id, ...rest})));
        }
        if (purchases && purchases.length > 0) {
            const purchasesToInsert = purchases.map(p => ({ ...p, user: userId, _id: p.id }));
            await Purchase.insertMany(purchasesToInsert.map(({id, ...rest}) => ({_id: id, ...rest})));
        }

        res.json({ msg: 'Data imported successfully' });
    } catch (err) {
        console.error('Import error:', err.message);
        res.status(500).send('Server Error');
    }
});


module.exports = router;
