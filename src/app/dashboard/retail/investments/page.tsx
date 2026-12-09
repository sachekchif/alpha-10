import { redirect } from 'next/navigation';

export default function InvestmentsRedirect() {
  redirect('/dashboard/retail/customers');
}
