import RetrieveQuoteForm from "@/components/RetrieveQuoteForm";

export default function RetrieveQuotePage() {
  return (
    <>
      <h1>Retrieve a saved quote</h1>
      <p className="lead">Enter the reference and email you used when you saved your quote.</p>
      <RetrieveQuoteForm />
    </>
  );
}
