(() => {
  "use strict";
  const root = document.getElementById("guestbook");
  if (!root) return;
  const emojis = ["👍","❤️","🎉","😊","👏","🌍"];
  const status = root.querySelector("#guestbook-status");
  const feedback = root.querySelector("#guestbook-feedback");
  const list = root.querySelector("#guestbook-list");
  const reactions = root.querySelector("#guestbook-reactions");
  const form = root.querySelector("form");
  const submit = form.querySelector("button[type=submit]");
  const buttons = new Map();
  let base = "";
  let voted = new Set();
  try { voted = new Set(JSON.parse(localStorage.getItem("guestbook-reacted-v1") || "[]")); } catch (_) {}
  async function api(path, body) {
    const opts = {credentials:"omit", cache:"no-store"};
    if (body !== undefined) Object.assign(opts,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(body)});
    const r = await fetch(base+path,opts);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || "Request failed. Please try again later.");
    return data;
  }
  for (const emoji of emojis) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "guestbook-reaction"; b.disabled = true;
    b.textContent = emoji + " 0"; b.setAttribute("aria-label","React "+emoji);
    b.setAttribute("aria-pressed", String(voted.has(emoji)));
    b.addEventListener("click", async () => {
      if (voted.has(emoji)) return;
      b.disabled = true;
      try {
        const data = await api("/guestbook/reaction",{emoji});
        voted.add(emoji);
        try {localStorage.setItem("guestbook-reacted-v1", JSON.stringify([...voted]));} catch (_) {}
        b.textContent = emoji+" "+data.count;
        b.setAttribute("aria-pressed","true");
      } catch (e) {feedback.textContent=e.message;b.disabled=false;}
    });
    buttons.set(emoji,b); reactions.appendChild(b);
  }
  function render(data) {
    for (const [emoji,b] of buttons) {
      const n = data.reactions.find(x=>x.emoji===emoji)?.count || 0;
      b.textContent=emoji+" "+n;
      b.disabled=voted.has(emoji);
    }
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
      form.reset();feedback.textContent="Thank you! Your comment will appear after approval.";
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
      render(await api("/guestbook"));submit.disabled=false;
    }catch(_){status.textContent="Comments and reactions are temporarily unavailable.";submit.disabled=true;}
  })();
})();
