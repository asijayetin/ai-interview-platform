import AnimatedFlowBackground from "./AnimatedFlowBackground";
import DashboardFlow from "./DashboardFlow";
import ContextBackground from "./ContextBackground";
import {backgroundRoutes} from "./backgroundRoutes";
import "./ContextBackground.css";

export default function RouteBackground({page,workspace,active}){
  // Active assessments and editors stay quiet and retain their own surfaces.
  if(active)return null;
  if(!workspace && page==="home")return <DashboardFlow/>;
  if(!workspace)return <AnimatedFlowBackground/>;
  const variant=backgroundRoutes[page];
  if(variant==="dashboard")return <DashboardFlow workspace/>;
  return variant?<ContextBackground key={page} variant={variant} page={page}/>:null;
}
