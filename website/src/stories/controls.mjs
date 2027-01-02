// Expose the editable inputs of the curated examples, keeping callbacks in the fixtures.
export const defaults = {
  TextField:{label:'Project name',placeholder:'Weekend plans',editable:true},
  Avatar:{name:'Alex Chen',size:'lg'},
  StatCard:{label:'Weekly rides',value:'12,084',trend:'up'},
  Banner:{tone:'info',title:'Express service resumes at noon'},
  CircularProgress:{label:'Download',value:72},
  ErrorMessage:{message:'Choose a departure station.'},
  LoadingSkeleton:{count:3},
  EmptyState:{title:'No saved routes',description:'Star a route to find it here.'},
  Toolbar:{title:'Saved stations'},
  CopyButton:{label:'Copy station name',value:'Union Square'},
  Toast:{title:'Route saved'},
  LinkButton:{title:'View on GitHub'},
};
export const controls = {
  Avatar:{size:{control:'radio',options:['sm','md','lg','xl']}},
  StatCard:{trend:{control:'radio',options:['up','down']}},
  Banner:{tone:{control:'radio',options:['info','success','neutral','danger']}},
  CircularProgress:{value:{control:{type:'range',min:0,max:100}}},
  LoadingSkeleton:{count:{control:{type:'range',min:1,max:10}}},
};
