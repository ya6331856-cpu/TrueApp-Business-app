/* TrueApp Business runtime: live data + auth for the preserved design screens. */
(() => {
  "use strict";
  const SB = "https://hvyvmyzrbhlbnhvpnpgp.supabase.co";
  const KEY = "sb_publishable_0xa9pC8maavuaVcWlh7Ipw_X9t5I3bY";
  const SESSION = "trueapp.session.v1";
  const page = location.pathname.split("/").pop() || "Main.dc.html";
  const root = document.body.querySelector(":scope > div");
  let session = null, user = null, conversationId = new URLSearchParams(location.search).get("conversation");
  let businessId = new URLSearchParams(location.search).get("business"), filter = "All", searchTerm = "";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const initial = value => String(value || "TB").trim().split(/\s+/).slice(0,2).map(x => x[0] || "").join("").toUpperCase();
  const divs = node => Array.from((node || root)?.children || []).filter(x => x.tagName === "DIV");
  const scroll = () => divs(root).find(x => /overflow-y:\s*auto/.test(x.getAttribute("style") || ""));
  const stamp = value => value ? new Date(value).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}) : "";
  function toast(message) {
    let node = document.getElementById("ta-toast");
    if (!node) { node=document.createElement("div"); node.id="ta-toast"; node.style.cssText="position:fixed;z-index:10002;left:16px;right:16px;bottom:28px;padding:14px;border-radius:14px;background:#141414;color:#fff;font:600 14px Inter,system-ui;text-align:center"; document.body.appendChild(node); }
    node.textContent=message; node.hidden=false; clearTimeout(node._timer); node._timer=setTimeout(()=>node.hidden=true,2800);
  }
  function addStyles() {
    if (document.getElementById("ta-runtime-style")) return;
    const style=document.createElement("style"); style.id="ta-runtime-style";
    style.textContent="#ta-overlay{position:fixed;inset:0;z-index:10000;background:#0009;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}.ta-modal{width:100%;max-width:410px;max-height:90dvh;overflow:auto;background:#fff;border-radius:24px;padding:22px;box-sizing:border-box;color:#141414;font-family:Inter,system-ui}.ta-modal h2{font-size:23px;margin:0 0 7px}.ta-modal p{font-size:13px;color:#6a6258;line-height:1.5;margin:0 0 18px}.ta-field{display:block;width:100%;box-sizing:border-box;border:1px solid #e8e4de;background:#faf8f5;border-radius:12px;min-height:46px;padding:0 12px;margin:8px 0 12px;font:14px Inter,system-ui}.ta-label{font-size:12px;font-weight:650}.ta-primary,.ta-secondary{display:block;width:100%;min-height:46px;margin-top:8px;border:0;border-radius:14px;font-weight:700}.ta-primary{background:#f26b1d;color:#141414}.ta-secondary{background:#f4f1ec;color:#141414}.ta-empty{margin:16px;padding:18px;border-radius:18px;background:#faf8f5;color:#6a6258;font-size:14px;line-height:1.5;text-align:center}.ta-action{border:0;border-radius:20px;min-height:40px;padding:0 14px;background:#f26b1d;color:#141414;font-weight:700}.ta-card{display:flex;align-items:center;gap:12px;margin:8px 0;padding:12px;border-radius:18px;background:#faf8f5;color:#141414;text-decoration:none}.ta-muted{font-size:12px;color:#777067}";
    document.head.appendChild(style);
  }
  function loadStored() { try { return JSON.parse(localStorage.getItem(SESSION) || "null"); } catch { return null; } }
  function saveSession(value) { session=value; user=value?.user || null; if(value)localStorage.setItem(SESSION,JSON.stringify(value)); else localStorage.removeItem(SESSION); }
  async function authPost(path, body) {
    const response=await fetch(SB+"/auth/v1/"+path,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data=await response.json().catch(()=>({})); if(!response.ok)throw Error(data.msg||data.message||data.error_description||"Authentication failed"); return data;
  }
  async function checkSession() {
    session=loadStored(); if(!session?.access_token)return;
    if(session.expires_at&&session.expires_at<Math.floor(Date.now()/1000)+90&&session.refresh_token){
      const fresh=await authPost("token?grant_type=refresh_token",{refresh_token:session.refresh_token});
      saveSession({...fresh,expires_at:Math.floor(Date.now()/1000)+(fresh.expires_in||3600)});
    }
    const response=await fetch(SB+"/auth/v1/user",{headers:{apikey:KEY,Authorization:"Bearer "+session.access_token}});
    if(!response.ok){saveSession(null);return;}
    user=await response.json(); session.user=user; localStorage.setItem(SESSION,JSON.stringify(session));
  }
  async function api(path, options={}) {
    const headers={apikey:KEY,Authorization:"Bearer "+(session?.access_token||KEY),...(options.headers||{})};
    if(options.body!==undefined)headers["Content-Type"]="application/json";
    const response=await fetch(SB+path,{method:options.method||"GET",headers,body:options.body===undefined?undefined:JSON.stringify(options.body)});
    const text=await response.text(); let data=null; try{data=text?JSON.parse(text):null;}catch{data=text;}
    if(!response.ok)throw Error(data?.message||data?.details||data?.hint||"Request failed ("+response.status+")"); return data;
  }
  function get(table, params={}) {
    const query=new URLSearchParams(); Object.entries(params).forEach(([key,value])=>{if(value!==undefined&&value!==null&&value!=="")query.set(key,String(value));});
    return api("/rest/v1/"+table+"?"+query.toString());
  }
  function insert(table, data) { return api("/rest/v1/"+table+"?select=*",{method:"POST",headers:{Prefer:"return=representation"},body:data}); }
  function update(table, params, data) { const query=new URLSearchParams(params); return api("/rest/v1/"+table+"?"+query.toString(),{method:"PATCH",headers:{Prefer:"return=representation"},body:data}); }
  function empty(message, label, action) {
    const node=document.createElement("div"); node.className="ta-empty";
    node.innerHTML="<b style='display:block;color:#29241f;margin-bottom:6px'>"+esc(message)+"</b>"+(label?"<button class='ta-action' data-action='"+esc(action)+"' style='margin-top:12px'>"+esc(label)+"</button>":"");
    return node;
  }
  function modal(title, description, fields, submit) {
    addStyles(); document.getElementById("ta-overlay")?.remove();
    const isAuthModal = title === "Welcome back" || title === "Create your account";
    const brand = isAuthModal
      ? "<div style='display:flex;align-items:center;gap:12px;margin-bottom:18px'><svg width='54' height='54' viewBox='0 0 108 108' role='img' aria-label='TrueApp Business logo'><rect width='108' height='108' rx='26' fill='#141414'/><path d='M20 23H89L81 40H59L52 84H37L44 40H13Z' fill='#FFFFFF'/><path d='M17 72C31 52 52 46 78 31L72 22L94 15L87 40L82 34C58 50 35 62 21 84C15 84 13 78 17 72Z' fill='#F26B1D'/></svg><span style='font-size:22px;font-weight:800;letter-spacing:-.6px;color:#141414'>TrueApp <span style='color:#F26B1D'>Business</span></span></div>"
      : "";
    const googleButton = isAuthModal
      ? "<button type='button' id='ta-google-login' style='width:100%;min-height:50px;border:1px solid #E6E1DA;border-radius:15px;background:#FFFFFF;color:#171717;display:flex;align-items:center;justify-content:center;gap:12px;font:700 14px Inter,system-ui'><span style='font-size:22px;font-weight:800;color:#4285F4'>G</span>Continue with Google</button><div style='display:flex;align-items:center;gap:12px;margin:16px 0;color:#8A837B;font-size:11px;font-weight:700;letter-spacing:.08em'><span style='height:1px;background:#E8E4DE;flex:1'></span>OR CONTINUE WITH EMAIL<span style='height:1px;background:#E8E4DE;flex:1'></span></div>"
      : "";
    const overlay=document.createElement("div"); overlay.id="ta-overlay";
    overlay.innerHTML="<div class='ta-modal'>"+brand+"<h2>"+esc(title)+"</h2><p>"+esc(description)+"</p>"+googleButton+
      "<form id='ta-form'>"+fields.map(field=>"<label class='ta-label'>"+esc(field.label)+"</label>"+
        (field.type==="textarea"?"<textarea class='ta-field' name='"+field.name+"' placeholder='"+esc(field.placeholder||"")+"' "+(field.required?"required":"")+"></textarea>":
        field.type==="select"?"<select class='ta-field' name='"+field.name+"' "+(field.required?"required":"")+">"+field.options.map(option=>"<option value='"+esc(option.value)+"'>"+esc(option.label)+"</option>").join("")+"</select>":
        "<input class='ta-field' name='"+field.name+"' type='"+(field.type||"text")+"' placeholder='"+esc(field.placeholder||"")+"' "+(field.required?"required":"")+(field.min?" min='"+field.min+"'":"")+(field.step?" step='"+field.step+"'":"")+">")).join("")+
      "<button class='ta-primary' type='submit'>Continue</button><button class='ta-secondary' type='button' id='ta-cancel'>Cancel</button><div id='ta-error' style='color:#b42318;font-size:12px;margin-top:8px'></div></form></div>";
    overlay.addEventListener("click",event=>{if(event.target===overlay)overlay.remove();}); document.body.appendChild(overlay);
    document.getElementById("ta-cancel").onclick=()=>overlay.remove();
    const googleButtonNode=document.getElementById("ta-google-login");
    if(googleButtonNode) googleButtonNode.addEventListener("click",async()=>{
      googleButtonNode.disabled=true;
      googleButtonNode.textContent="Opening Google…";
      try{await startGoogleSignIn();}
      catch(reason){toast(reason.message||"Could not open Google sign-in.");googleButtonNode.disabled=false;googleButtonNode.innerHTML="<span style='font-size:22px;font-weight:800;color:#4285F4'>G</span>Continue with Google";}
    });
    document.getElementById("ta-form").onsubmit=async event=>{
      event.preventDefault(); const button=event.currentTarget.querySelector("[type=submit]"), error=document.getElementById("ta-error");
      button.disabled=true; button.textContent="Please wait…";
      try{await submit(Object.fromEntries(new FormData(event.currentTarget).entries()));overlay.remove();}
      catch(reason){error.textContent=reason.message||"Something went wrong.";button.disabled=false;button.textContent="Continue";}
    };
  }
  async function startGoogleSignIn(){
    const redirectTo="trueappbusiness://auth/callback";
    const params=new URLSearchParams({
      provider:"google",
      redirect_to:redirectTo,
      scopes:"openid email profile",
      prompt:"select_account"
    });
    localStorage.setItem("trueapp.oauth.returnPage",page);
    // Open Supabase Auth in the external browser. Android returns to the app
    // through the registered trueappbusiness://auth/callback deep link.
    window.location.href=SB+"/auth/v1/authorize?"+params.toString();
  }

  window.handleTrueAppOAuthCallback=async function(callbackUrl){
    try{
      const callback=new URL(callbackUrl);
      const params=new URLSearchParams(callback.hash.replace(/^#/,""));
      const error=params.get("error_description")||params.get("error")||callback.searchParams.get("error_description")||callback.searchParams.get("error");
      if(error)throw new Error(error.replace(/\\+/g," "));
      const accessToken=params.get("access_token")||callback.searchParams.get("access_token");
      const refreshToken=params.get("refresh_token")||callback.searchParams.get("refresh_token");
      if(!accessToken||!refreshToken)throw new Error("Google did not return a valid sign-in session. Please try again.");
      const response=await fetch(SB+"/auth/v1/user",{headers:{apikey:KEY,Authorization:"Bearer "+accessToken}});
      const authUser=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(authUser.message||"Could not verify the Google account.");
      const expiresIn=Number(params.get("expires_in")||3600);
      saveSession({
        access_token:accessToken,
        refresh_token:refreshToken,
        token_type:params.get("token_type")||"bearer",
        expires_in:expiresIn,
        expires_at:Math.floor(Date.now()/1000)+expiresIn,
        user:authUser
      });
      document.getElementById("ta-overlay")?.remove();
      await boot();
      toast("Google account connected successfully.");
    }catch(error){
      console.error("TrueApp Google sign-in:",error);
      toast(error.message||"Google sign-in could not be completed.");
    }
  };

  function auth(mode) {
    const signup=mode==="signup";
    modal(signup?"Create your account":"Welcome back",signup?"Create an account to connect with businesses.":"Sign in to access your chats, groups and orders.",
      (signup?[{name:"name",label:"Your name",required:true,placeholder:"Full name"}]:[]).concat([
        {name:"email",label:"Email address",type:"email",required:true,placeholder:"you@example.com"},
        {name:"password",label:"Password",type:"password",required:true,placeholder:"At least 8 characters"}]),
      async values=>{
        let data;
        if(signup){if(values.password.length<8)throw Error("Use at least 8 characters for your password.");data=await authPost("signup",{email:values.email.trim(),password:values.password,data:{full_name:values.name.trim()}});if(!data.access_token){toast("Confirm your email, then sign in.");return;}}
        else data=await authPost("token?grant_type=password",{email:values.email.trim(),password:values.password});
        saveSession({...data,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)}); await boot(); toast("Signed in successfully.");
      });
    const cancel=document.getElementById("ta-cancel"); cancel.textContent=signup?"Back to sign in":"Create account"; cancel.onclick=()=>auth(signup?"signin":"signup");
  }
  function requireUser(){if(user)return true;auth("signin");return false;}
  let categories=[],businesses=[];
  async function loadDirectory(){
    [categories,businesses]=await Promise.all([
      get("categories",{select:"id,name,slug,icon_key",is_active:"eq.true",order:"sort_order.asc"}),
      get("businesses",{select:"id,name,slug,tagline,description,city,state,logo_url,cover_url,category_id",listing_status:"eq.published",order:"created_at.desc",limit:100})
    ]);
  }
  function clearPreviewStories(){
    const strip=divs(root).find(node=>/overflow-x:\s*auto/.test(node.getAttribute("style")||"")&&node.textContent.includes("My update"));
    if(!strip)return;
    const ownUpdate=Array.from(strip.children).find(node=>node.textContent.includes("My update"));
    strip.replaceChildren(...(ownUpdate?[ownUpdate]:[]));
  }
  function logo(business,size){
    const source=business.logo_url&&/^https:\/\//i.test(business.logo_url)?business.logo_url:null;
    const background=source?"background-image:url('"+esc(source)+"');background-size:cover;background-position:center":"background:#141414;color:#f26b1d";
    return "<span style='width:"+size+"px;height:"+size+"px;flex:none;border-radius:15px;display:grid;place-items:center;overflow:hidden;font-weight:750;"+background+"'>"+(source?"":esc(initial(business.name)))+"</span>";
  }
  function businessRow(business){return "<a class='ta-card' href='Profile.dc.html?business="+encodeURIComponent(business.id)+"'>"+logo(business,46)+"<span style='flex:1'><b style='display:block;font-size:14px'>"+esc(business.name)+"</b><span class='ta-muted'>"+esc([business.tagline,business.city].filter(Boolean).join(" · "))+"</span></span><b style='font-size:12px;color:#b94b12'>View</b></a>";}
  async function loadDiscover(){
    const area=scroll(); if(!area)return; await loadDirectory();
    const headings=Array.from(area.querySelectorAll("h2"));
    const categoryHeading=headings.find(x=>x.textContent.trim().toUpperCase()==="CATEGORIES");
    const featuredHeading=headings.find(x=>x.textContent.trim().toUpperCase()==="FEATURED");
    const cityHeading=headings.find(x=>x.textContent.trim().toUpperCase()==="IN YOUR CITY");
    if(categoryHeading?.nextElementSibling)categoryHeading.nextElementSibling.innerHTML=categories.map(category=>{
      const icons={code:"⌘",building:"⌂",store:"▣",utensils:"♨",truck:"⇢",wrench:"⚒",briefcase:"▣",grid:"⠿"};
      return "<button data-category='"+category.id+"' style='border:0;background:none;padding:0'><span style='display:grid;place-items:center;width:50px;height:50px;border-radius:16px;background:#f4f1ec'>"+(icons[category.icon_key]||"✦")+"</span><span style='font-size:11px'>"+esc(category.name)+"</span></button>";
    }).join("");
    const matches=businesses.filter(b=>(!searchTerm||[b.name,b.city,b.tagline,b.description].join(" ").toLowerCase().includes(searchTerm))&&(!window.taCategory||b.category_id===window.taCategory));
    if(featuredHeading){const old=featuredHeading.nextElementSibling;if(old?.tagName==="A")old.remove();const strip=document.createElement("div");strip.style.cssText="display:flex;overflow-x:auto;gap:10px";strip.innerHTML=matches.slice(0,6).map(businessRow).join("");if(!matches.length)strip.appendChild(empty("No published businesses are available yet."));featuredHeading.after(strip);}
    if(cityHeading){let node=cityHeading.nextElementSibling;while(node&&node.tagName!=="H2"){const next=node.nextElementSibling;node.remove();node=next;}const wrap=document.createElement("div");wrap.innerHTML=matches.map(businessRow).join("");if(!matches.length)wrap.appendChild(empty("No matching businesses found."));cityHeading.after(wrap);}
    const input=area.querySelector("input[placeholder*='Search businesses']");if(input&&!input._taBound){input._taBound=true;input.oninput=()=>{searchTerm=input.value.trim().toLowerCase();loadDiscover().catch(error=>toast(error.message));};}
  }
  async function loadChats(){
    const area=scroll();if(!area)return;
    clearPreviewStories();
    if(!user){area.replaceChildren(empty("Sign in to access your chats.","Sign in","signin"));return;}
    // Avoid a PostgREST OR across an embedded relation. Fetch customer and
    // business-owner conversations separately, then merge by conversation ID.
    const ownedBusinesses=await get("businesses",{select:"id",owner_id:"eq."+user.id});
    const customerConversations=await get("conversations",{
      select:"id,business_id,subject,updated_at,businesses(id,name,owner_id)",
      created_by:"eq."+user.id,order:"updated_at.desc",limit:80
    });
    const ownerConversations=ownedBusinesses.length
      ? await get("conversations",{
          select:"id,business_id,subject,updated_at,businesses(id,name,owner_id)",
          business_id:"in.("+ownedBusinesses.map(item=>item.id).join(",")+")",
          order:"updated_at.desc",limit:80
        })
      : [];
    const unique=new Map();
    [...customerConversations,...ownerConversations].forEach(item=>unique.set(item.id,item));
    const rows=[...unique.values()].sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at)).slice(0,80);
    area.replaceChildren();
    if(!rows.length){area.appendChild(empty("Your chats will appear here when you contact a published business.","Find businesses","discover"));return;}
    for(const conversation of rows){
      const messages=await get("messages",{select:"body,created_at",conversation_id:"eq."+conversation.id,order:"created_at.desc",limit:1});
      const business=conversation.businesses||{},row=document.createElement("a");
      row.href="Chat.dc.html?conversation="+conversation.id;row.className="ta-card";
      row.innerHTML=logo(business,50)+"<span style='flex:1'><b>"+esc(business.name||"Business chat")+"</b><small class='ta-muted' style='display:block'>"+esc(messages[0]?.body||conversation.subject||"Start a conversation")+"</small></span><small class='ta-muted'>"+esc(stamp(messages[0]?.created_at||conversation.updated_at))+"</small>";
      area.appendChild(row);
    }
  }
  async function startChat(){
    if(!requireUser())return;await loadDirectory();if(!businesses.length){toast("No published businesses to contact yet.");return;}
    modal("Start a new chat","Choose a business to contact.",[{name:"business_id",label:"Business",type:"select",options:businesses.map(b=>({value:b.id,label:b.name}))},{name:"subject",label:"What do you need?",placeholder:"Tell the business what you need"}],async values=>{const created=await insert("conversations",{business_id:values.business_id,created_by:user.id,subject:values.subject||null});location.href="Chat.dc.html?conversation="+created[0].id;});
  }
  async function loadChat(){
    const area=scroll(),input=document.querySelector("input[placeholder='Message']");if(!area)return;
    if(!user||!conversationId){area.replaceChildren(empty("Sign in and open a conversation to send messages.","Sign in","signin"));return;}
    const conversation=(await get("conversations",{select:"id,businesses(name)",id:"eq."+conversationId,limit:1}))[0];if(!conversation){area.replaceChildren(empty("Conversation unavailable."));return;}
    const title=Array.from(divs()[0]?.querySelectorAll("div")||[]).find(x=>!x.children.length&&x.textContent.includes("SSRAY Global"));if(title)title.textContent=conversation.businesses?.name||"Business chat";
    const rows=await get("messages",{select:"id,body,sender_id,created_at",conversation_id:"eq."+conversationId,order:"created_at.asc",limit:200});area.replaceChildren();
    if(!rows.length)area.appendChild(empty("This is the beginning of your conversation."));
    rows.forEach(message=>{const mine=message.sender_id===user.id,bubble=document.createElement("div");bubble.style.cssText="align-self:"+(mine?"flex-end":"flex-start")+";max-width:82%;padding:10px 14px;border-radius:18px;background:"+(mine?"#141414":"#fff")+";color:"+(mine?"#fff":"#141414")+";font-size:14px;margin:4px 0;white-space:pre-wrap";bubble.innerHTML=esc(message.body)+"<div style='font-size:10px;text-align:right;margin-top:4px'>"+esc(stamp(message.created_at))+"</div>";area.appendChild(bubble);});
    area.scrollTop=area.scrollHeight;if(input&&!input._taBound){input._taBound=true;input.onkeydown=async event=>{if(event.key!=="Enter"||event.shiftKey)return;event.preventDefault();const body=input.value.trim();if(!body)return;input.value="";try{await insert("messages",{conversation_id:conversationId,sender_id:user.id,body});await loadChat();}catch(error){toast(error.message);}};}
    if(!window.taChatPoll)window.taChatPoll=setInterval(()=>loadChat().catch(()=>{}),7000);
  }
  async function loadGroups(){
    const area=scroll();if(!area||!user)return;const [groups,members]=await Promise.all([get("business_groups",{select:"id,name,description,created_by,is_private",order:"created_at.desc"}),get("group_members",{select:"group_id",user_id:"eq."+user.id})]);
    const joined=new Set(members.map(x=>x.group_id)),headings=Array.from(area.querySelectorAll("h2")),mine=headings.find(x=>x.textContent.toUpperCase().includes("YOUR GROUPS")),join=headings.find(x=>x.textContent.toUpperCase().includes("COMMUNITIES")),own=[],publicGroups=[];
    groups.forEach(group=>{const member=joined.has(group.id)||group.created_by===user.id,html="<div class='ta-card'><span style='flex:1'><b>"+esc(group.name)+"</b><small class='ta-muted' style='display:block'>"+esc(group.description||"Business community")+"</small></span>"+(member?"<small>Joined</small>":"<button class='ta-action' data-action='join' data-id='"+group.id+"'>Join</button>")+"</div>";(member?own:publicGroups).push(html);});
    if(mine){let node=mine.nextElementSibling;while(node&&node!==join){const next=node.nextElementSibling;node.remove();node=next;}const wrap=document.createElement("div");wrap.innerHTML=own.join("")||"<div class='ta-empty'>No joined groups yet.</div>";mine.after(wrap);}
    if(join){let node=join.nextElementSibling;while(node){const next=node.nextElementSibling;node.remove();node=next;}const wrap=document.createElement("div");wrap.innerHTML=publicGroups.join("")||"<div class='ta-empty'>No public groups available yet.</div>";join.after(wrap);}
    const pinned=Array.from(area.querySelectorAll("div")).find(x=>x.textContent.includes("PINNED ANNOUNCEMENT"));if(pinned)pinned.remove();
  }
  async function createGroup(){
    if(!requireUser())return;modal("Create a group","Start a community for business owners and customers.",[{name:"name",label:"Group name",required:true},{name:"description",label:"Description",type:"textarea"},{name:"is_private",label:"Visibility",type:"select",options:[{value:"false",label:"Public"},{value:"true",label:"Private"}]}],async values=>{await insert("business_groups",{created_by:user.id,name:values.name,description:values.description||null,is_private:values.is_private==="true"});await loadGroups();toast("Group created.");});
  }
  function updateOrderSummary(rows){
    const counts={
      "New":rows.filter(order=>order.status==="placed").length,
      "In progress":rows.filter(order=>["accepted","in_progress"].includes(order.status)).length,
      "Completed":rows.filter(order=>order.status==="completed").length
    };
    const labels=Array.from(root.querySelectorAll("div")).filter(node=>node.children.length===0&&Object.prototype.hasOwnProperty.call(counts,node.textContent.trim()));
    labels.forEach(label=>{const value=label.nextElementSibling;if(value)value.textContent=String(counts[label.textContent.trim()]);});
  }
  async function loadOrders(){
    const area=scroll();if(!area)return;
    if(!user){updateOrderSummary([]);area.replaceChildren(empty("Sign in to view your orders.","Sign in","signin"));return;}
    const rows=await get("orders",{select:"id,status,total_amount,customer_note,created_at,businesses(name)",order:"created_at.desc"});
    updateOrderSummary(rows);
    const filtered=rows.filter(order=>filter==="All"||(filter==="New"&&order.status==="placed")||(filter==="In progress"&&["accepted","in_progress"].includes(order.status))||(filter==="Completed"&&order.status==="completed"));
    area.replaceChildren();
    if(!filtered.length){area.appendChild(empty("No orders yet. Real customer orders will appear here."));return;}
    filtered.forEach(order=>{
      const card=document.createElement("div");card.className="ta-card";card.style.display="block";
      card.innerHTML="<b>"+esc(order.businesses?.name||"Business order")+"</b><p style='font-size:13px'>"+esc(order.customer_note||"Order details")+"</p><b>₹"+Number(order.total_amount||0).toLocaleString("en-IN")+"</b><small class='ta-muted' style='display:block'>"+esc(order.status)+" · "+new Date(order.created_at).toLocaleDateString()+"</small>";
      area.appendChild(card);
    });
  }
  async function createBusiness(){
    if(!requireUser())return;categories=await get("categories",{select:"id,name",is_active:"eq.true"});
    modal("Create your business profile","Use real details. New listings are reviewed before publishing.",[{name:"name",label:"Business name",required:true},{name:"category_id",label:"Category",type:"select",options:categories.map(c=>({value:c.id,label:c.name}))},{name:"tagline",label:"Short description"},{name:"city",label:"City"},{name:"state",label:"State"},{name:"description",label:"About your business",type:"textarea"}],async values=>{
      const slug=values.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Math.random().toString(36).slice(2,7);
      await insert("businesses",{owner_id:user.id,name:values.name,slug,category_id:values.category_id,tagline:values.tagline||null,city:values.city||null,state:values.state||null,description:values.description||null});
      toast("Business saved. Listing pending review.");if(page==="Profile.dc.html")await loadProfile();
    });
  }
  async function loadProfile(){
    const area=scroll();if(!area)return;const businesses=businessId?await get("businesses",{select:"*",id:"eq."+businessId,limit:1}):user?await get("businesses",{select:"*",owner_id:"eq."+user.id,limit:1}):[],business=businesses[0];
    if(!business){area.replaceChildren(empty("No business profile found for this account.",user?"Create business profile":"Sign in",user?"create-business":"signin"));return;}
    Array.from(area.querySelectorAll("*")).filter(x=>!x.children.length).forEach(node=>{if(node.textContent.trim()==="SSRAY Global Private Limited")node.textContent=business.name;if(node.textContent.trim()==="Facility management, manpower and IT services")node.textContent=business.tagline||business.description||"Business services";if(node.textContent.trim()==="[CITY, STATE]")node.textContent=[business.city,business.state].filter(Boolean).join(", ");});
    const heading=Array.from(area.querySelectorAll("h2")).find(x=>x.textContent.trim().toLowerCase()==="catalog");if(heading){const items=await get("catalog_items",{select:"id,name,item_type,description,price",business_id:"eq."+business.id,is_active:"eq.true"});let node=heading.nextElementSibling;while(node&&node.tagName!=="H2"){const next=node.nextElementSibling;node.remove();node=next;}const wrap=document.createElement("div");wrap.innerHTML=items.length?items.map(item=>"<div class='ta-card'><span style='flex:1'><b>"+esc(item.name)+"</b><small class='ta-muted' style='display:block'>"+esc(item.description||item.item_type)+"</small></span><b>"+(item.price==null?"Ask for price":"₹"+Number(item.price).toLocaleString("en-IN"))+"</b></div>").join(""):"<div class='ta-muted'>No catalogue items yet.</div>";heading.after(wrap);if(user?.id===business.owner_id){const button=document.createElement("button");button.className="ta-action";button.textContent="Add item";button.onclick=addCatalogItem;wrap.appendChild(button);}}
    const edit=area.querySelector("button[aria-label='Edit profile']");if(edit)edit.onclick=createBusiness;
  }
  async function addCatalogItem(){
    if(!requireUser())return;const owned=await get("businesses",{select:"id,name",owner_id:"eq."+user.id});if(!owned.length){await createBusiness();return;}
    modal("Add a product or service","Add a real item to your catalogue.",[{name:"business_id",label:"Business",type:"select",options:owned.map(b=>({value:b.id,label:b.name}))},{name:"item_type",label:"Type",type:"select",options:[{value:"service",label:"Service"},{value:"product",label:"Product"}]},{name:"name",label:"Name",required:true},{name:"description",label:"Description",type:"textarea"},{name:"price",label:"Price (INR)",type:"number",min:"0",step:"0.01"}],async values=>{await insert("catalog_items",{business_id:values.business_id,item_type:values.item_type,name:values.name,description:values.description||null,price:values.price?Number(values.price):null});toast("Catalogue item saved.");if(page==="Profile.dc.html")await loadProfile();});
  }
  function bindActions(){
    document.addEventListener("click",async event=>{
      const category=event.target.closest("[data-category]");if(category){window.taCategory=window.taCategory===category.dataset.category?null:category.dataset.category;await loadDiscover();return;}
      const action=event.target.closest("[data-action]");if(action){try{if(action.dataset.action==="signin")auth("signin");else if(action.dataset.action==="discover")location.href="Discover.dc.html";else if(action.dataset.action==="create-business")await createBusiness();else if(action.dataset.action==="join"&&requireUser()){await insert("group_members",{group_id:action.dataset.id,user_id:user.id});await loadGroups();}}catch(error){toast(error.message);}return;}
      if(event.target.closest("button[aria-label='New chat']")){startChat().catch(error=>toast(error.message));return;}
      const button=event.target.closest("button");if(!button)return;const label=button.textContent.trim();
      if(label==="New group")createGroup().catch(error=>toast(error.message));
      else if(label==="Add item")addCatalogItem().catch(error=>toast(error.message));
      else if(["All","New","In progress","Completed"].includes(label)){filter=label;loadOrders().catch(error=>toast(error.message));}
    });
  }
  async function boot(){
    await checkSession();
    if(page==="Discover.dc.html")await loadDiscover();
    if(page==="Main.dc.html")await loadChats();
    if(page==="Chat.dc.html")await loadChat();
    if(page==="Groups.dc.html"){
      if(user)await loadGroups();
      else {const area=scroll();if(area)area.replaceChildren(empty("Sign in to view groups.","Sign in","signin"));}
    }
    if(page==="Orders.dc.html")await loadOrders();
    if(page==="Profile.dc.html")await loadProfile();
    if(!user&&page!=="Discover.dc.html")auth("signin");
  }
  addStyles();bindActions();boot().catch(error=>{console.error(error);toast(error.message||"Unable to load data.");});
})();