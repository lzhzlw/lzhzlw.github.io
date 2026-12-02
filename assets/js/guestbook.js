(() => {
  "use strict";
  const root = document.getElementById("guestbook");
  if (!root) return;
  const status = root.querySelector("#guestbook-status");
  const feedback = root.querySelector("#guestbook-feedback");
  const list = root.querySelector("#guestbook-list");
  const form = root.querySelector("form");
  const submit = form.querySelector("button[type=submit]");
  let base = "";
  async function api(path, body) {
    const opts = {credentials:"omit", cache:"no-store"};
    if (body !== undefined) Object.assign(opts,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(body)});
    const r = await fetch(base+path,opts);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("HTTP " + r.status + ": " + (data.error || "Request failed."));
    return data;
  }
  function render(data) {
    list.replaceChildren();
    if (!data.comments.length) {
      const p=document.createElement("p"); p.className="guestbook-muted"; p.textContent="No comments yet. Be the first to leave a message!"; list.appendChild(p);
    }
    for (const c of data.comments) {
      const article=document.createElement("article"); article.className="guestbook-comment";
      const header=document.createElement("div"); header.className="guestbook-comment-header";
      const name=document.createElement("strong");name.textContent=c.name;
      const date=document.createElement("time"); date.dateTime=c.created_at; date.textContent=new Date(c.created_at).toLocaleDateString();
      const message=document.createElement("p");message.textContent=c.message;message.style.whiteSpace="pre-wrap";
      header.append(name,date);article.append(header,message);list.appendChild(article);
    }
    status.textContent="";
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();submit.disabled=true;feedback.textContent="";
    try {
      await api("/guestbook/comment",{name:form.elements.namedItem("name").value,message:form.elements.namedItem("message").value,website:form.elements.namedItem("website").value});
      form.reset();
      feedback.textContent="Thank you! Your comment has been posted.";
      try { render(await api("/guestbook")); }
      catch (_) { feedback.textContent="Comment posted. Refresh the page to see it."; }
    } catch(e){feedback.textContent=e.message;}
    finally {submit.disabled=false;}
  });
  (async()=>{
    try {
      const response=await fetch("/assets/data/visitor-config.json",{cache:"no-cache"});
      if(!response.ok)throw new Error("Configuration unavailable");
      const c=await response.json();
      if(!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/i.test(c.worker_url||""))throw new Error("Service not configured");
      base=c.worker_url.replace(/\/$/,"");
      const data=await api("/guestbook");
      if (data.mode !== "direct") throw new Error("Worker upgrade required (expected mode: direct)");
      if (!Array.isArray(data.comments)) throw new Error("Invalid comments response");
      render(data);submit.disabled=false;
    }catch(e){status.textContent="Comments temporarily unavailable: " + (e.message || "Connection failed") + ". Refresh to retry.";submit.disabled=true;console.error("Guestbook initialization failed:",e);}
  })();
})();
