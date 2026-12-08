import { LastMonthReport, PaymentRecord, Product, Role } from "../types/intent";

export const ROLE_PERMISSIONS: Record<Role, Set<string>> = {
  admin: new Set([
    "catalog:read",
    "catalog:compare",
    "payments:read",
    "payments:diagnose",
    "reports:generate",
    "reports:export",
  ]),
  analyst: new Set([
    "catalog:read",
    "catalog:compare",
    "payments:read",
    "payments:diagnose",
    "reports:generate",
    "reports:export",
  ]),
  viewer: new Set(["catalog:read", "payments:read", "reports:generate"]),
};

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "PRD-101",
    name: "Nexus Cloud Pro",
    category: "Infrastructure",
    priceMonthly: 149,
    sla: "99.99%",
    storageTb: 5,
    seats: 25,
  },
  {
    id: "PRD-102",
    name: "Nexus Cloud Scale",
    category: "Infrastructure",
    priceMonthly: 299,
    sla: "99.995%",
    storageTb: 20,
    seats: 100,
  },
  {
    id: "PRD-103",
    name: "Nexus Cloud Enterprise",
    category: "Infrastructure",
    priceMonthly: 699,
    sla: "99.999%",
    storageTb: 100,
    seats: 500,
  },
  {
    id: "PRD-104",
    name: "Pulse Analytics Starter",
    category: "Analytics",
    priceMonthly: 79,
    sla: "99.9%",
    storageTb: 1,
    seats: 10,
  },
];

export const MOCK_PAYMENTS: PaymentRecord[] = [
  {
    txnId: "TXN-8841",
    customer: "Aarav Mehta",
    amount: 299,
    currency: "USD",
    status: "FAILED",
    errorCode: "ISSUER_3DS_TIMEOUT",
    rootCause: "3D-Secure challenge timed out at issuing bank gateway after 45s.",
    recommendedFix: "Retry via secondary acquirer or re-send 3DS verification prompt.",
    createdAt: "2026-12-08 11:15 UTC",
  },
  {
    txnId: "TXN-8842",
    customer: "Priya Nair",
    amount: 149,
    currency: "USD",
    status: "FAILED",
    errorCode: "INSUFFICIENT_FUNDS",
    rootCause: "Issuing bank declined charge due to insufficient available balance.",
    recommendedFix: "Prompt customer to switch payment card or billing account.",
    createdAt: "2026-12-08 13:40 UTC",
  },
  {
    txnId: "TXN-8843",
    customer: "Rohan Kapoor",
    amount: 699,
    currency: "USD",
    status: "SUCCESS",
    errorCode: null,
    rootCause: null,
    recommendedFix: null,
    createdAt: "2026-12-08 14:05 UTC",
  },
];

export const LAST_MONTH_REPORT: LastMonthReport = {
  period: "November 2026",
  generatedAt: new Date().toISOString(),
  totalOrders: 1420,
  grossRevenueUsd: 318450,
  paymentSuccessRatePct: 97.6,
  avgResolutionMinutes: 11.4,
  rows: [
    { id: "PRD-102", name: "Nexus Cloud Scale", units: 610, revenueUsd: 182390 },
    { id: "PRD-101", name: "Nexus Cloud Pro", units: 690, revenueUsd: 102810 },
    { id: "PRD-103", name: "Nexus Cloud Enterprise", units: 120, revenueUsd: 33250 },
  ],
};