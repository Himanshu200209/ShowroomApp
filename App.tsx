
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { BillingForm } from './components/BillingForm.tsx';
import { BillPreview } from './components/BillPreview.tsx';
import { Reports } from './components/Reports.tsx';
import { Item, Bill, Brand, User, TransactionType, CustomerCredits, Purchase } from './types.ts';
import { ReceiptIcon } from './components/icons/ReceiptIcon.tsx';
import { ChartBarIcon } from './components/icons/ChartBarIcon.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { HomeIcon } from './components/icons/HomeIcon.tsx';
import { SunIcon } from './components/icons/SunIcon.tsx';
import { MoonIcon } from './components/icons/MoonIcon.tsx';
import { LogoutIcon } from './components/icons/LogoutIcon.tsx';
import { Login, GoogleCredential } from './components/Login.tsx';
import { Purchases } from './components/Purchases.tsx';
import { BoxIcon } from './components/icons/BoxIcon.tsx';
import { CreateProfile } from './components/CreateProfile.tsx';
import { Clock } from './components/Clock.tsx';

const API_BASE_URL = 'http://localhost:5000/api';

const incrementInvoiceNumber = (invoice: string): string => {
  if (!invoice) return '1';
  const match = invoice.match(/^(.*?)(\d+)$/);
  if (match) {
    const prefix = match[1];
    const numberStr = match[2];
    const nextNumber = parseInt(numberStr, 10) + 1;
    const nextNumberStr = String(nextNumber).padStart(numberStr.length, '0');
    return `${prefix}${nextNumberStr}`;
  }
  return invoice;
};

const getTodayDateString = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const App: React.FC = () => {
  const defaultAddress = "SQUIREHOOD, MACCHAR CHAURAHA\nSTATION ROAD ORAI - 285001";
  
  // Auth & Config State
  const [user, setUser] = useState<(User & { token: string }) | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingMessage, setLoadingMessage] = useState<string>("Initializing...");
  
  // Data State
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [gstNumber, setGstNumber] = useState<string>('');
  const [allBills, setAllBills] = useState<Bill[]>([]);
  const [allPurchases, setAllPurchases] = useState<Purchase[]>([]);
  const [customerCredits, setCustomerCredits] = useState<CustomerCredits>({});
  
  // UI/Form State
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'billing' | 'reports' | 'purchases'>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [lastCustomInvNo, setLastCustomInvNo] = useState<string | null>(null);

  // Billing Form State
  const [customerName, setCustomerName] = useState<string>('');
  const [mobileNumber, setMobileNumber] = useState<string>('');
  const [address, setAddress] = useState<string>(defaultAddress);
  const [billDate, setBillDate] = useState<string>(getTodayDateString());
  const [showroomBrand, setShowroomBrand] = useState<Brand>(Brand.Squirehood);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card'>('Cash');
  const [items, setItems] = useState<Item[]>([]);
  const [isBillGenerated, setIsBillGenerated] = useState<boolean>(false);
  const [generatedBills, setGeneratedBills] = useState<Bill[] | null>(null);
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [transactionType, setTransactionType] = useState<TransactionType>('Sale');
  const [creditToApply, setCreditToApply] = useState<string>('');
  const [finalizeError, setFinalizeError] = useState<string>('');
  const [customBillNumber, setCustomBillNumber] = useState<string>('');
  const [useCustomBillNumber, setUseCustomBillNumber] = useState<boolean>(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('showroomUser');
    if (storedUser) setUser(JSON.parse(storedUser));

    const storedTheme = localStorage.getItem('theme');
    if (storedTheme === 'dark') setTheme('dark');
    
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  const fetchData = useCallback(async () => {
    if (!user?.token) return;
    setIsLoading(true);
    setLoadingMessage("Syncing data from server...");
    try {
      const response = await fetch(`${API_BASE_URL}/data`, {
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch data');
      
      const data = await response.json();
      setCompanyName(data.profile?.companyName || null);
      setGstNumber(data.profile?.gstNumber || '');
      setLastCustomInvNo(data.profile?.lastCustomInvNo || null);
      setAllBills(data.bills || []);
      setAllPurchases(data.purchases || []);
      setCustomerCredits(data.credits || {});

    } catch (error) {
      console.error("Error fetching data:", error);
      alert("Could not connect to the backend server. Please ensure it's running.");
      handleLogout(); // Log out if we can't reach the server
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [user?.token]);

  useEffect(() => {
    if (user) {
        fetchData();
    }
  }, [user, fetchData]);


  const itemCatalog = useMemo(() => {
    const seen = new Set<string>();
    const catalog: { name: string, code: string, mrp: number }[] = [];
    [...allBills].reverse().forEach(bill => {
      bill.items.forEach(item => {
        const normalizedName = item.name.trim().toUpperCase();
        if (normalizedName && !seen.has(normalizedName)) {
          seen.add(normalizedName);
          catalog.push({ name: item.name, code: item.code, mrp: item.mrp });
        }
      });
    });
    allPurchases.forEach(purchase => {
        purchase.items.forEach(item => {
            const normalizedName = item.name.trim().toUpperCase();
            if (normalizedName && !seen.has(normalizedName)) {
                seen.add(normalizedName);
                catalog.push({ name: item.name, code: item.code, mrp: 0 });
            }
        });
    });
    return catalog.sort((a, b) => a.name.localeCompare(b.name));
  }, [allBills, allPurchases]);


  const handleThemeToggle = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  
  const handleLoginSuccess = (credential: GoogleCredential) => {
    const loggedInUser = {
      id: credential.user.sub,
      name: credential.user.name,
      email: credential.user.email,
      picture: credential.user.picture,
      token: credential.token,
    };
    setUser(loggedInUser);
    localStorage.setItem('showroomUser', JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('showroomUser');
    if (window.google) window.google.accounts.id.disableAutoSelect();
  };

  const handleCreateProfile = async (name: string) => {
    if (!name.trim() || !user) return;
    try {
        const response = await fetch(`${API_BASE_URL}/profile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user.token}`
            },
            body: JSON.stringify({ companyName: name.trim().toUpperCase() })
        });
        if (!response.ok) throw new Error('Server error');
        const data = await response.json();
        setCompanyName(data.companyName);
    } catch (error) {
        console.error("Error creating profile:", error);
        alert("Could not save profile. Please check your backend connection.");
    }
  };

  const handleAddItem = useCallback((item: Omit<Item, 'id'>) => {
    setItems(prev => [...prev, { ...item, id: String(Date.now() + Math.random()) }]);
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    if (editingItemId === id) setEditingItemId(null);
    setItems(prev => prev.filter(item => item.id !== id));
  }, [editingItemId]);

  const handleUpdateItem = useCallback((id: string, updatedData: Omit<Item, 'id' | 'netValue'>) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, ...updatedData };
        const discountAmount = updatedItem.mrp * (updatedItem.discountPercentage / 100);
        updatedItem.netValue = updatedItem.mrp - discountAmount;
        return updatedItem;
      }
      return item;
    }));
    setEditingItemId(null);
  }, []);

  const handleNewBill = useCallback(() => {
    setCustomerName(''); setMobileNumber(''); setShowroomBrand(Brand.Squirehood);
    setPaymentMethod('Cash'); setItems([]); setIsBillGenerated(false);
    setGeneratedBills(null); setEditingBillId(null); setEditingItemId(null);
    setAddress(defaultAddress); setBillDate(getTodayDateString());
    setTransactionType('Sale'); setCreditToApply(''); setFinalizeError('');
    if (lastCustomInvNo) {
        setCustomBillNumber(incrementInvoiceNumber(lastCustomInvNo));
        setUseCustomBillNumber(true);
    } else {
        setCustomBillNumber(''); setUseCustomBillNumber(false);
    }
  }, [lastCustomInvNo]);

  const handleAddPurchase = async (purchase: Omit<Purchase, 'id'>) => {
    if (!user) return alert('User not logged in.');
    try {
        const response = await fetch(`${API_BASE_URL}/purchases`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user.token}`
            },
            body: JSON.stringify(purchase)
        });
        if (!response.ok) throw new Error('Failed to add purchase');
        await fetchData(); // Refetch all data to update UI
        alert('Purchase recorded successfully!');
    } catch (error) {
        console.error("Error adding purchase:", error);
        alert("Failed to record purchase.");
    }
  };
  
  const processAndFinalizeBill = async (isUpdate: boolean) => {
    setFinalizeError('');
    if (!customerName.trim() || !mobileNumber.trim() || items.length === 0) {
      setFinalizeError("Customer Name, Mobile Number, and at least one item are required.");
      return;
    }
    if (!user) {
        setFinalizeError("User not logged in.");
        return;
    }

    setEditingItemId(null);
    const billTotal = items.reduce((sum, item) => sum + item.netValue * item.quantity, 0);
    const creditToApplyNum = parseFloat(creditToApply) || 0;
    
    const finalPayable = billTotal - creditToApplyNum;

    const billData: Omit<Bill, 'id'> = {
      customerName, mobileNumber, items, date: new Date(billDate).getTime(), showroomBrand,
      paymentMethod: finalPayable > 0 ? paymentMethod : 'Cash', address, gstNumber,
      transactionType, originalBillId: transactionType !== 'Sale' ? items.find(i => i.quantity < 0)?.id : undefined,
      creditApplied: creditToApplyNum, creditGenerated: 0, // Server will calculate generated credit
      customInvoiceNumber: useCustomBillNumber ? customBillNumber.trim() : undefined,
    };
    
    try {
        const url = isUpdate && editingBillId ? `${API_BASE_URL}/bills/${editingBillId}` : `${API_BASE_URL}/bills`;
        const method = isUpdate ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user.token}`
            },
            body: JSON.stringify(billData)
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to save transaction');
        }
        
        const finalBill = await response.json();

        await fetchData(); // Refetch all data to get latest credits and bill list

        setGeneratedBills([finalBill]);
        setIsBillGenerated(true);
        setEditingBillId(null);
        setCreditToApply('');

    } catch (error) {
        console.error("Error finalizing transaction:", error);
        setFinalizeError((error as Error).message || "Failed to save transaction. Please check connection and try again.");
    }
  };

  const handleGenerateBill = () => processAndFinalizeBill(false);
  const handleUpdateBill = () => processAndFinalizeBill(true);
  
  const handleStartEdit = (billId: string) => {
    const billToEdit = allBills.find(b => b.id === billId);
    if (billToEdit) {
      setCustomerName(billToEdit.customerName); setMobileNumber(billToEdit.mobileNumber);
      setShowroomBrand(billToEdit.showroomBrand); setPaymentMethod(billToEdit.paymentMethod);
      setItems(billToEdit.items); setAddress(billToEdit.address || defaultAddress);
      setGstNumber(billToEdit.gstNumber || '');
      setBillDate(new Date(billToEdit.date).toISOString().split('T')[0]);
      setEditingBillId(billId); setTransactionType(billToEdit.transactionType);
      setCreditToApply(String(billToEdit.creditApplied));
      setCustomBillNumber(billToEdit.customInvoiceNumber || '');
      setUseCustomBillNumber(!!billToEdit.customInvoiceNumber);
      setCurrentPage('billing'); setIsBillGenerated(false); setGeneratedBills(null);
      setEditingItemId(null); setFinalizeError('');
    }
  };

  const handleDeleteBill = async (billId: string) => {
    if (!user) return alert('User not logged in.');
    const billToDelete = allBills.find(b => b.id === billId);
    if (!billToDelete) return;

    if (window.confirm(`Are you sure you want to permanently delete Bill #${billToDelete.customInvoiceNumber || billId}? This will also reverse any credit changes. This cannot be undone.`)) {
      try {
        const response = await fetch(`${API_BASE_URL}/bills/${billId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${user.token}` },
        });
        if (!response.ok) throw new Error('Failed to delete bill');

        await fetchData(); // Refetch all data
      } catch (e) {
        console.error("Delete failed: ", e);
        alert("Failed to delete bill. Please try again.");
      }
    }
  };

  const handleImportData = async (data: {bills: Bill[], credits: CustomerCredits, purchases: Purchase[]}) => {
    if (!user) return alert("Please log in before importing.");
    if (window.confirm("This will OVERWRITE all cloud data with the contents of this backup file. This cannot be undone. Are you sure?")) {
        setIsLoading(true); setLoadingMessage("Importing data... Do not close this window.");
        try {
            const response = await fetch(`${API_BASE_URL}/import`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user.token}`,
              },
              body: JSON.stringify(data),
            });
            if (!response.ok) throw new Error('Import failed on the server.');
            await fetchData(); // Refresh data from server
            alert("Data imported successfully!");
        } catch (error) {
            console.error("Import error:", error);
            alert("An error occurred during import. Data may be in an inconsistent state.");
        } finally {
            setIsLoading(false); setLoadingMessage("");
        }
    }
  }

  const navigateTo = (page: 'dashboard' | 'billing' | 'reports' | 'purchases') => {
    if (currentPage === page) return;
    setCurrentPage(page);
  };
  
  const NavLink: React.FC<{ page: 'dashboard' | 'billing' | 'reports' | 'purchases', children: React.ReactNode }> = ({ page, children }) => (
     <button onClick={() => navigateTo(page)} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${currentPage === page ? 'text-royal-700 dark:text-royal-400 font-semibold' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'}`}>
       {children}
     </button>
  );

  // --- Render Logic ---
  if (!user) return <Login onLoginSuccess={handleLoginSuccess} />;
  if (isLoading) return <div className="flex justify-center items-center min-h-screen text-lg font-semibold">{loadingMessage}</div>;
  if (!companyName) return <CreateProfile onCreateProfile={handleCreateProfile} />;

  return (
    <div className="min-h-screen font-sans pb-24 md:pb-0 text-gray-800 dark:text-gray-200">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-6">
               <h1 className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">{companyName}</h1>
               <nav className="hidden md:flex items-center space-x-2">
                 <NavLink page="dashboard"><HomeIcon /><span>Dashboard</span></NavLink>
                 <NavLink page="billing"><ReceiptIcon /><span>Billing</span></NavLink>
                 <NavLink page="purchases"><BoxIcon /><span>Purchases</span></NavLink>
                 <NavLink page="reports"><ChartBarIcon /><span>Reports</span></NavLink>
               </nav>
            </div>
            <div className="flex items-center space-x-3">
              <img src={user.picture} alt={user.name} className="h-8 w-8 rounded-full" />
              <button onClick={handleThemeToggle} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-cream-50 dark:hover:bg-gray-700" aria-label="Toggle theme">
                {theme === 'light' ? <MoonIcon /> : <SunIcon />}
              </button>
              <button onClick={handleLogout} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-cream-50 dark:hover:bg-gray-700" aria-label="Logout">
                <LogoutIcon />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in-up" key={currentPage}>
        {currentPage === 'dashboard' && <Dashboard onNavigate={navigateTo} companyName={companyName} />}
        {currentPage === 'billing' && (
          isBillGenerated && generatedBills ? (
            <div className="text-center space-y-6 animate-fade-in">
                <div className="max-w-md mx-auto bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 p-4 rounded-md print-hidden">
                    <h2 className="text-xl font-bold text-green-800 dark:text-green-300">Transaction Finalized Successfully!</h2>
                </div>
                <div className="max-w-sm mx-auto" id="bill-to-print">
                    <BillPreview bill={generatedBills[0]}/>
                </div>
                 <div className="flex flex-wrap justify-center gap-4 print-hidden">
                    <button onClick={handleNewBill} className="bg-royal-600 hover:bg-royal-700 text-white font-bold py-3 px-6 rounded-lg">Create New Bill</button>
                    <button onClick={() => window.print()} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg">Print Bill</button>
                </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5">
                <BillingForm
                  customerName={customerName} setCustomerName={setCustomerName} mobileNumber={mobileNumber} setMobileNumber={setMobileNumber}
                  onAddItem={handleAddItem} showroomBrand={showroomBrand} setShowroomBrand={setShowroomBrand} paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod} address={address} setAddress={setAddress} gstNumber={gstNumber} setGstNumber={setGstNumber}
                  billDate={billDate} setBillDate={setBillDate} isEditing={!!editingBillId} transactionType={transactionType}
                  setTransactionType={setTransactionType} setItems={setItems} allBills={allBills} customerCredits={customerCredits}
                  creditToApply={creditToApply} setCreditToApply={setCreditToApply} items={items} onNewBill={handleNewBill}
                  customBillNumber={customBillNumber} setCustomBillNumber={setCustomBillNumber} useCustomBillNumber={useCustomBillNumber}
                  setUseCustomBillNumber={setUseCustomBillNumber}
                  itemCatalog={itemCatalog}
                />
              </div>
              <div className="lg:col-span-7">
                 <BillPreview
                    bill={{ customerName, mobileNumber, items, showroomBrand, paymentMethod, address, gstNumber,
                        date: new Date(billDate).getTime(), id: editingBillId ?? 'preview-id', transactionType: transactionType,
                        creditApplied: parseFloat(creditToApply) || 0, creditGenerated: 0, customInvoiceNumber: useCustomBillNumber ? customBillNumber.trim() : undefined,
                    }}
                    onRemoveItem={handleRemoveItem} editingItemId={editingItemId} setEditingItemId={setEditingItemId} onUpdateItem={handleUpdateItem}
                 />
                 {finalizeError && <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-md text-center">{finalizeError}</div>}
                 {items.length > 0 && !editingItemId && (
                    <button onClick={editingBillId ? handleUpdateBill : handleGenerateBill}
                        className="w-full mt-6 bg-green-600 hover:bg-green-700 text-white font-bold py-3 text-lg rounded-lg">
                        {editingBillId ? 'Update Transaction' : 'Generate & Finalize Transaction'}
                    </button>
                 )}
              </div>
            </div>
          )
        )}
        {currentPage === 'purchases' && <Purchases allPurchases={allPurchases} onAddPurchase={handleAddPurchase} />}
        {currentPage === 'reports' && <Reports bills={allBills} customerCredits={customerCredits} allPurchases={allPurchases} onImportData={handleImportData} onEditBill={handleStartEdit} onDeleteBill={handleDeleteBill} />}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t grid grid-cols-4 md:hidden z-50">
          <button onClick={() => navigateTo('dashboard')} className={`flex flex-col items-center p-3 w-full ${currentPage === 'dashboard' ? 'text-royal-600 bg-royal-50' : 'text-gray-500'}`}><HomeIcon /><span className="text-xs mt-1">Dashboard</span></button>
          <button onClick={() => navigateTo('billing')} className={`flex flex-col items-center p-3 w-full ${currentPage === 'billing' ? 'text-royal-600 bg-royal-50' : 'text-gray-500'}`}><ReceiptIcon /><span className="text-xs mt-1">Billing</span></button>
          <button onClick={() => navigateTo('purchases')} className={`flex flex-col items-center p-3 w-full ${currentPage === 'purchases' ? 'text-royal-600 bg-royal-50' : 'text-gray-500'}`}><BoxIcon /><span className="text-xs mt-1">Purchases</span></button>
          <button onClick={() => navigateTo('reports')} className={`flex flex-col items-center p-3 w-full ${currentPage === 'reports' ? 'text-royal-600 bg-royal-50' : 'text-gray-500'}`}><ChartBarIcon /><span className="text-xs mt-1">Reports</span></button>
      </div>
      <Clock />
    </div>
  );
};

export default App;
