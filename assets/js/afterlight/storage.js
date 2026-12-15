// Some private windows and downloaded copies allow reads even when every
// durable write fails. Keep that tab's newer state ahead of the stale copy.
export function persistence(browser){
  const tabKey=name=>name+"-tab";
  function read(name){
    const tab=tabKey(name);
    try{if(typeof browser.history.state?.[tab]==="string")return browser.history.state[tab]}catch{}
    try{
      const value=browser.sessionStorage.getItem(tab);
      if(value!==null)return value;
    }catch{}
    try{return browser.localStorage.getItem(name)}catch{return null}
  }
  function write(name,value,{restart=false}={}){
    const tab=tabKey(name);
    const data=JSON.stringify(value);
    let durable=true;
    try{browser.localStorage.setItem(name,data)}catch{
      durable=false;
      try{browser.sessionStorage.setItem(tab,data)}catch{
        // If both stores are blocked, only carry a *blank* replacement
        // across the restart. Never put the player's notes into history.
        if(restart)try{browser.history.replaceState({...browser.history.state,[tab]:data},"")}catch{}
        return "memory";
      }
    }
    if(durable)try{browser.sessionStorage.removeItem(tab)}catch{}
    try{
      if(browser.history.state?.[tab]){
        const state={...browser.history.state};
        delete state[tab];
        browser.history.replaceState(state,"");
      }
    }catch{}
    return durable?"local":"tab";
  }
  return {read,write};
}
