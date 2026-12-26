export type Attribute={id:string;name:string;type:"text"|"phone"|"email"|"number"};
export type Status={id:string;name:string;values:string[];ordered:boolean};
export type Channel="whatsapp"|"email";
export type Pitch={id:string;name:string;channel?:Channel;message:string;subject?:string;enabled:boolean};
export type Lead={id:string;values:Record<string,string>;statuses:Record<string,string>;createdAt:string;archived?:boolean;source?:string};
export type TeamUser={id:string;name:string;phone:string;username:string;role:string;permissions:string[]};
export type Workspace={id:string;name:string;attributes:Attribute[];statuses:Status[];pitches:Pitch[];leads:Lead[];users:TeamUser[]};
export type AppData={workspaces:Workspace[];activeId:string|null};
