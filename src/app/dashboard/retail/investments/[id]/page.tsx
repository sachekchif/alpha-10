import { redirect } from 'next/navigation';

export default function InvestmentRedirect() {
  redirect('/dashboard/retail/customers');
}
