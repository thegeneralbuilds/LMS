import type { ReactNode } from "react";

export function Metric({label,value,icon}:{label:string;value:number;icon:ReactNode}){return <div className="metric-card"><div className="metric-icon">{icon}</div><span>{label}</span><strong>{value}</strong><small>Current workspace</small></div>}
