import { Maximize2, X, Minus, Plus, History, ArrowUp, Code2, Target, BookOpen, ChartNoAxesColumnIncreasing,
  Compass, Headphones, Sparkles, Copy, RefreshCw, ArrowRight, Trash2, Check, Mail, FileText, Pencil } from "lucide-react";
const icons={expand:Maximize2,close:X,minus:Minus,plus:Plus,history:History,send:ArrowUp,code:Code2,target:Target,
  book:BookOpen,chart:ChartNoAxesColumnIncreasing,compass:Compass,support:Headphones,spark:Sparkles,
  copy:Copy,refresh:RefreshCw,arrow:ArrowRight,trash:Trash2,check:Check,mail:Mail,file:FileText,edit:Pencil};
export default function AviIcon({name,size=18}) {
  const Icon=icons[name] || Sparkles;
  return <Icon size={size} strokeWidth={1.7} aria-hidden="true"/>;
}
