import { useState } from "react";

export default function CheckoutTestGuide() {
  const [notice, setNotice] = useState("");
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText("success@razorpay");
      setNotice("Test ID copied.");
    } catch {
      setNotice("Copy the test ID shown above.");
    }
  };
  return <details className="checkout-test-guide">
    <summary>How to test UPI checkout</summary>
    <ol>
      <li>Select Pay ₹259 to open Razorpay Checkout.</li>
      <li>Choose UPI. Razorpay may show a QR code or app selection instead of an ID field.</li>
      <li>If Razorpay offers a test UPI ID field, enter <code>success@razorpay</code>. Complete the simulated payment to verify access.</li>
    </ol>
    <button type="button" className="checkout-test-copy" onClick={copyId}>Copy success@razorpay</button>
    {notice && <span role="status"> {notice}</span>}
    <p>Manual UPI ID entry is being phased out by Razorpay. If the field is available, use <code>failure@razorpay</code> to test a decline. Test mode does not move real money. Real UPI QR and app payments require live mode.</p>
  </details>;
}
