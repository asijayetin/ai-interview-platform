import {ShieldAlert} from "lucide-react";
import CodingDialog from "./CodingDialog";
import "./IntegrityWarning.css";
export default function IntegrityWarning({onClose}) {
  return <CodingDialog title="Assessment focus warning" onClose={onClose}
    actions={<button type="button" className="cw-dialog-primary" onClick={onClose}>Resume assessment</button>}>
    <div className="integrity-warning-content"><ShieldAlert size={25}/><p>The assessment window lost focus. Returning to this window helps keep your session uninterrupted. This event may be recorded for review.</p></div>
  </CodingDialog>;
}
