

export enum Brand {
  Squirehood = 'Squirehood',
  Niftans = 'Niftans',
  MishraCollection = 'Mishra Collection',
}

export interface Item {
  id: string;
  code: string;
  name: string;
  size: string; // Added for accurate inventory tracking
  mrp: number;
  quantity: number; // Can be negative for returns/exchanges
  discountPercentage: number;
  netValue: number; // Net value per single item after discount
}

export type TransactionType = 'Sale' | 'Exchange' | 'Return';

export interface Bill {
  id: string;
  customerName: string;
  mobileNumber: string;
  items: Item[];
  date: number; // Storing as a timestamp (Date.now())
  showroomBrand: Brand;
  paymentMethod: 'Cash' | 'Card';
  address: string;
  gstNumber?: string;
  transactionType: TransactionType;
  originalBillId?: string; // For linking exchanges/returns
  creditApplied: number; // Amount of store credit used in this bill
  creditGenerated: number; // Amount of store credit generated (returns, or exchange difference)
  customInvoiceNumber?: string; // New field for custom bill numbers
}

export interface PurchasedItem {
  id: string;
  name: string;
  code: string;
  size: string;
  quantity: number;
  value: number; // Actual cost of the item, not MRP
}

export interface Purchase {
  id: string;
  date: number;
  supplier?: string;
  items: PurchasedItem[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export interface CustomerCredits {
    [mobileNumber: string]: number; // Keyed by customer mobile number
}