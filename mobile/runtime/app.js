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
  let directoryLoaded = false, ownProfile = null, activeBusiness = null, activeConversation = null, chatBusy = false, conversationCache = new Map();
  let chatSearchTerm = "", chatEntries = [];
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
    style.textContent=[
      "#ta-overlay{position:fixed;inset:0;z-index:10000;background:#0009;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}",
      ".ta-modal{width:100%;max-width:410px;max-height:90dvh;overflow:auto;background:#fff;border-radius:24px;padding:22px;box-sizing:border-box;color:#141414;font-family:Inter,system-ui}",
      ".ta-modal h2{font-size:23px;margin:0 0 7px}.ta-modal p{font-size:13px;color:#6a6258;line-height:1.5;margin:0 0 18px}",
      ".ta-field{display:block;width:100%;box-sizing:border-box;border:1px solid #e8e4de;background:#faf8f5;border-radius:12px;min-height:46px;padding:0 12px;margin:8px 0 12px;font:14px Inter,system-ui}",
      ".ta-label{font-size:12px;font-weight:650}.ta-primary,.ta-secondary{display:block;width:100%;min-height:46px;margin-top:8px;border:0;border-radius:14px;font-weight:700}",
      ".ta-primary{background:#f26b1d;color:#141414}.ta-secondary{background:#f4f1ec;color:#141414}",
      ".ta-empty{margin:16px;padding:18px;border-radius:18px;background:#faf8f5;color:#6a6258;font-size:14px;line-height:1.5;text-align:center}",
      ".ta-action{border:0;border-radius:20px;min-height:40px;padding:0 14px;background:#f26b1d;color:#141414;font-weight:700}",
      ".ta-card{display:flex;align-items:center;gap:12px;margin:8px 0;padding:12px;border-radius:18px;background:#faf8f5;color:#141414;text-decoration:none}",
      ".ta-muted{font-size:12px;color:#777067}.ta-avatar{display:inline-grid;place-items:center;overflow:hidden;flex:none;border-radius:50%;background:#171717;color:#f26b1d;font-weight:750;letter-spacing:.02em}",
      ".ta-avatar img{width:100%;height:100%;object-fit:cover;display:block}.ta-story-strip{display:flex;gap:14px;padding:10px 18px 12px;overflow-x:auto;overscroll-behavior-x:contain}",
      ".ta-story-tile{width:64px;flex:none;border:0;background:transparent;padding:0;display:flex;flex-direction:column;align-items:center;gap:6px;color:#4f4a43;font:12px Inter,system-ui}",
      ".ta-story-ring{width:60px;height:60px;padding:3px;box-sizing:border-box;border-radius:50%;border:2px solid #f26b1d;display:grid;place-items:center}",
      ".ta-chat-search{position:relative;margin:8px 16px 10px;min-height:48px;border:1px solid #e8e4de;border-radius:16px;background:#f4f1ec;display:flex;align-items:center;gap:10px;padding:0 14px;box-sizing:border-box}",
      ".ta-chat-search svg{width:19px;height:19px;flex:none;color:#777067}",
      ".ta-chat-search input{width:100%;min-width:0;height:46px;border:0;outline:0;background:transparent;color:#171717;font:14px Inter,system-ui}",
      ".ta-chat-search input::placeholder{color:#777067}",
      ".ta-chat-search button{border:0;background:transparent;color:#777067;font-size:20px;width:28px;height:32px}",
      ".ta-avatar{position:relative;color:#777067;background:#eeeae4}",
      ".ta-avatar-business{color:#694b35;background:#eee5db}",
      ".ta-avatar-group{color:#65527b;background:#eee8f4}",
      ".ta-avatar img{position:absolute;inset:0}",
      ".ta-chat-row{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid #f0ede8;background:#fff}",
      ".ta-chat-open{display:flex;align-items:center;gap:12px;flex:1;min-width:0;color:#141414;text-decoration:none}",
      ".ta-chat-copy{min-width:0;flex:1}.ta-chat-copy strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px;font-weight:650}",
      ".ta-chat-copy small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px;font-size:13px;color:#777067}",
      ".ta-chat-more{border:0;background:transparent;color:#777067;font-size:22px;width:34px;height:42px;border-radius:18px}",
      ".ta-sheet{position:fixed;inset:0;z-index:10010;background:#0009;display:flex;align-items:flex-end;justify-content:center;padding:12px;box-sizing:border-box}",
      ".ta-sheet-panel{width:100%;max-width:460px;background:#fff;border-radius:22px 22px 16px 16px;padding:18px;box-sizing:border-box;color:#141414;max-height:88dvh;overflow:auto}",
      ".ta-sheet-panel button{font-family:Inter,system-ui}.ta-sheet-row{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid #eee}",
      ".ta-sheet-action{width:100%;text-align:left;border:0;background:#fff;padding:14px 4px;font-size:15px;color:#171717;border-bottom:1px solid #eee}",
      "#ta-story-viewer{position:fixed;inset:0;z-index:10020;background:#101010;color:#fff;display:flex;flex-direction:column;padding:14px;box-sizing:border-box}",
      "#ta-story-viewer .ta-story-media{flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;border-radius:18px;background:#000}",
      "#ta-story-viewer img,#ta-story-viewer video{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain}",
      ".ta-review{padding:12px 0;border-bottom:1px solid #eee}.ta-stars{color:#f26b1d;letter-spacing:2px;font-size:15px}",
      "button:disabled{opacity:.55}"
    ].join("");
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
  function remove(table, params) { const query=new URLSearchParams(params); return api("/rest/v1/"+table+"?"+query.toString(),{method:"DELETE",headers:{Prefer:"return=representation"}}); }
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
  async function loadDirectory(force=false){
    if(directoryLoaded&&!force)return;
    [categories,businesses]=await Promise.all([
      get("categories",{select:"id,name,slug,icon_key",is_active:"eq.true",order:"sort_order.asc"}),
      get("businesses",{select:"id,name,slug,tagline,description,city,state,logo_url,cover_url,category_id,owner_id",listing_status:"eq.published",order:"created_at.desc",limit:100})
    ]);
    directoryLoaded=true;
  }
  function avatarHtml(person,size){
    const name=person?.display_name||person?.name||"Account";
    const source=person?.avatar_url||person?.logo_url||"";
    const safeSource=/^https:\/\//i.test(source)?esc(source):"";
    const kind=person?.is_group?"group":person?.is_business?"business":"person";
    const fallback=kind==="business"
      ? "<svg viewBox='0 0 48 48' width='58%' height='58%' aria-hidden='true'><path d='M8 41V17l16-9v33M24 18h16v23M4 41h40M15 22h4m-4 7h4m-4 7h4m10-12h5m-5 7h5m-5 7h5' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/></svg>"
      : kind==="group"
      ? "<svg viewBox='0 0 48 48' width='60%' height='60%' aria-hidden='true'><circle cx='18' cy='17' r='7' fill='none' stroke='currentColor' stroke-width='2.5'/><circle cx='33' cy='19' r='5' fill='none' stroke='currentColor' stroke-width='2.5'/><path d='M5 39c0-8 5-13 13-13s13 5 13 13M29 29c7-1 13 3 14 10' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round'/></svg>"
      : "<svg viewBox='0 0 48 48' width='58%' height='58%' aria-hidden='true'><circle cx='24' cy='17' r='8' fill='none' stroke='currentColor' stroke-width='2.5'/><path d='M8 42c0-9 6-15 16-15s16 6 16 15' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round'/></svg>";
    return "<span class='ta-avatar ta-avatar-"+kind+"' role='img' aria-label='"+esc(name)+"' style='width:"+size+"px;height:"+size+"px'>"+fallback+
      (safeSource?"<img src='"+safeSource+"' alt='"+esc(name)+"' loading='lazy' onerror='this.remove()'>":"")+"</span>";
  }
  function logo(business,size){return avatarHtml({...business,is_business:true},size);}
  function businessRow(business){return "<a class='ta-card' href='Profile.dc.html?business="+encodeURIComponent(business.id)+"'>"+logo(business,46)+"<span style='flex:1'><b style='display:block;font-size:14px'>"+esc(business.name)+"</b><span class='ta-muted'>"+esc([business.tagline,business.city].filter(Boolean).join(" · "))+"</span></span><b style='font-size:12px;color:#b94b12'>View</b></a>";}
  function storyStrip(){
    let strip=document.getElementById("ta-story-strip");
    if(!strip){
      strip=Array.from(root.children).find(node=>node.tagName==="DIV"&&node.textContent.includes("My update"));
      if(strip)strip.id="ta-story-strip";
    }
    return strip;
  }
  async function uploadUserMedia(file,folder){
    if(!requireUser())return null;
    if(!file)throw Error("Please choose a file.");
    const allowed=["image/jpeg","image/png","image/webp","video/mp4"];
    if(!allowed.includes(file.type))throw Error("Use JPG, PNG, WebP or MP4.");
    const max=file.type==="video/mp4"?20*1024*1024:5*1024*1024;
    if(file.size>max)throw Error(file.type==="video/mp4"?"Video must be 20 MB or smaller.":"Image must be 5 MB or smaller.");
    const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4"}[file.type];
    const path=user.id+"/"+folder+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+"."+ext;
    const response=await fetch(SB+"/storage/v1/object/business-assets/"+path.split("/").map(encodeURIComponent).join("/"),{
      method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+session.access_token,"Content-Type":file.type,"x-upsert":"false"},body:file
    });
    const body=await response.text();let data={};try{data=body?JSON.parse(body):{};}catch{}
    if(!response.ok)throw Error(data.message||data.error||"Media upload failed ("+response.status+").");
    return SB+"/storage/v1/object/public/business-assets/"+path.split("/").map(encodeURIComponent).join("/");
  }
  async function getOwnProfile(){
    if(!user)return null;
    const rows=await get("profiles",{select:"id,display_name,avatar_url,city",id:"eq."+user.id,limit:1});
    ownProfile=rows[0]||{id:user.id,display_name:user.user_metadata?.full_name||user.email?.split("@")[0]||"Your profile",avatar_url:null,city:null};
    if(!rows.length){
      try{await insert("profiles",ownProfile);}catch(error){if(!/duplicate|409/i.test(error.message))throw error;}
    }
    return ownProfile;
  }
  async function renderStories(){
    const strip=storyStrip();if(!strip)return;
    strip.classList.add("ta-story-strip");strip.replaceChildren();
    if(!user){strip.hidden=true;return;}
    strip.hidden=false;
    try{
      const profile=await getOwnProfile();
      const stories=await get("stories",{select:"id,user_id,media_url,media_type,caption,created_at,expires_at",expires_at:"gt."+new Date().toISOString(),order:"created_at.asc",limit:150});
      const userIds=[...new Set(stories.map(item=>item.user_id))];
      const people=userIds.length?await get("profiles",{select:"id,display_name,avatar_url,city",id:"in.("+userIds.join(",")+")"}):[];
      const byId=new Map(people.map(person=>[person.id,person]));byId.set(user.id,profile);
      const grouped=new Map();
      stories.forEach(item=>{if(!grouped.has(item.user_id))grouped.set(item.user_id,[]);grouped.get(item.user_id).push(item);});
      const groups=[...grouped.entries()].map(([id,items])=>({user_id:id,person:byId.get(id)||{display_name:"Business"},stories:items}));
      const own=groups.find(group=>group.user_id===user.id);
      const ownButton=document.createElement("button");ownButton.className="ta-story-tile";
      ownButton.innerHTML="<span class='ta-story-ring' style='border-style:dashed;border-color:#b8b1a6;position:relative'>"+avatarHtml(profile,50)+"<span data-story-add='1' style='position:absolute;right:-1px;bottom:-1px;width:22px;height:22px;border-radius:50%;background:#f26b1d;color:#141414;display:grid;place-items:center;font-size:18px;border:2px solid white'>+</span></span><span>My update</span>";
      ownButton.onclick=()=>own?openStoryViewer(own,0):uploadStory();
      ownButton.querySelector("[data-story-add]").onclick=event=>{event.stopPropagation();uploadStory();};strip.appendChild(ownButton);
      groups.filter(group=>group.user_id!==user.id).forEach(group=>{
        const tile=document.createElement("button");tile.className="ta-story-tile";
        tile.innerHTML="<span class='ta-story-ring'>"+avatarHtml(group.person,50)+"</span><span>"+esc((group.person.display_name||group.person.name||"Business").split(" ")[0])+"</span>";
        tile.onclick=()=>openStoryViewer(group,0);strip.appendChild(tile);
      });
    }catch(error){console.warn("Story list:",error);strip.replaceChildren();}
  }
  async function uploadStory(){
    if(!requireUser())return;
    const picker=document.createElement("input");picker.type="file";picker.accept="image/*,video/mp4";picker.style.display="none";document.body.appendChild(picker);
    picker.onchange=async()=>{
      const file=picker.files&&picker.files[0];picker.remove();if(!file)return;
      try{
        const url=await uploadUserMedia(file,"stories"),mediaType=file.type==="video/mp4"?"video":"image";
        await insert("stories",{user_id:user.id,media_url:url,media_type:mediaType,caption:null,expires_at:new Date(Date.now()+86400000).toISOString()});
        await renderStories();toast("Your update is live for 24 hours.");
      }catch(error){toast(error.message||"Could not upload story.");}
    };
    picker.click();
  }
  function openStoryViewer(group,startIndex){
    let index=startIndex||0;const items=group.stories||[];if(!items.length)return;
    const viewer=document.createElement("div");viewer.id="ta-story-viewer";
    function draw(){
      const item=items[index];
      const media=item.media_type==="video"?"<video src='"+esc(item.media_url)+"' autoplay playsinline controls></video>":"<img src='"+esc(item.media_url)+"' alt='Story'>";
      viewer.innerHTML="<div style='display:flex;align-items:center;gap:10px;padding:4px 0 14px'>"+avatarHtml(group.person,38)+
        "<div style='flex:1'><b>"+esc(group.person.display_name||group.person.name||"Update")+"</b><div style='font-size:11px;color:#c9c5c0'>"+esc(stamp(item.created_at))+"</div></div>"+
        "<button id='ta-story-close' style='border:0;background:transparent;color:white;font-size:26px;padding:4px 10px'>×</button></div>"+
        "<div style='height:3px;background:#555;border-radius:3px;margin-bottom:10px'><div style='width:"+((index+1)/items.length*100)+"%;height:3px;border-radius:3px;background:#f26b1d'></div></div>"+
        "<div class='ta-story-media'>"+media+"</div><div style='min-height:62px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 2px'>"+
        "<span style='font-size:14px'>"+esc(item.caption||"")+"</span>"+
        (item.user_id===user.id?"<button id='ta-story-delete' style='border:0;background:transparent;color:#ff8f62'>Delete</button>":"")+
        "<button id='ta-story-next' style='border:0;border-radius:22px;background:#f26b1d;color:#141414;padding:10px 18px;font-weight:700'>"+(index===items.length-1?"Done":"Next")+"</button></div>";
      viewer.querySelector("#ta-story-close").onclick=()=>viewer.remove();
      const del=viewer.querySelector("#ta-story-delete");
      if(del)del.onclick=async()=>{try{await remove("stories",{id:"eq."+item.id});items.splice(index,1);if(!items.length){viewer.remove();await renderStories();}else{index=Math.min(index,items.length-1);draw();await renderStories();}}catch(error){toast(error.message);}};
      viewer.querySelector("#ta-story-next").onclick=()=>{if(index<items.length-1){index++;draw();}else viewer.remove();};
      if(item.user_id!==user.id)insert("story_views",{story_id:item.id,viewer_id:user.id}).catch(()=>{});
    }
    document.getElementById("ta-story-viewer")?.remove();document.body.appendChild(viewer);draw();
  }
  function pruneChatHome(){
    const area=scroll();
    Array.from(root.children).forEach(node=>{
      if(node===area||node.tagName!=="DIV")return;
      const content=node.textContent||"";
      if(node.hasAttribute("data-locked")||(/Catalog/.test(content)&&/Quick replies/.test(content)&&/Broadcast/.test(content)))node.remove();
      else if(/Customers/.test(content)&&/Suppliers/.test(content))node.remove();
    });
    const strip=storyStrip();if(strip)strip.id="ta-story-strip";
    root.querySelector("button[aria-label='Search']")?.remove();
  }
  function addChatSearchBar(){
    const strip=storyStrip(),area=scroll();if(!strip||!area)return;
    let wrap=document.getElementById("ta-chat-search-wrap");
    if(!wrap){
      wrap=document.createElement("div");wrap.id="ta-chat-search-wrap";wrap.className="ta-chat-search";
      wrap.innerHTML="<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' aria-hidden='true'><circle cx='10.8' cy='10.8' r='6.8'></circle><path d='m16 16 5 5'></path></svg><input id='ta-chat-search' type='search' autocomplete='off' placeholder='Search chats or messages' aria-label='Search chats or messages'><button type='button' id='ta-chat-search-clear' aria-label='Clear search' hidden>×</button>";
      strip.after(wrap);
      const input=wrap.querySelector("#ta-chat-search"),clear=wrap.querySelector("#ta-chat-search-clear");
      input.addEventListener("input",()=>{
        chatSearchTerm=input.value.trim().toLocaleLowerCase();
        clear.hidden=!input.value;renderChatEntries(area);
      });
      clear.addEventListener("click",()=>{input.value="";chatSearchTerm="";clear.hidden=true;renderChatEntries(area);input.focus();});
    }else if(wrap.previousElementSibling!==strip)strip.after(wrap);
  }
  function renderChatEntries(area){
    if(!area)return;
    const term=chatSearchTerm;
    const filtered=chatEntries.filter(entry=>{
      if(!term)return true;
      const person=entry.person||{},business=entry.conversation.businesses||{};
      return [person.display_name,person.name,business.name,entry.conversation.subject,entry.message?.body]
        .filter(Boolean).some(value=>String(value).toLocaleLowerCase().includes(term));
    });
    area.replaceChildren();
    if(!filtered.length){
      area.appendChild(term?empty("No chats or messages match your search."):empty("Your chats will appear here when you contact a business.","Find businesses","discover"));
      return;
    }
    filtered.forEach(entry=>{
      const {conversation,person,message}=entry,row=document.createElement("div");
      row.className="ta-chat-row";
      const link=document.createElement("a");link.className="ta-chat-open";link.href="Chat.dc.html?conversation="+conversation.id;
      link.innerHTML=avatarHtml(person,52)+"<span class='ta-chat-copy'><strong>"+esc(person.display_name||"Account")+"</strong><small>"+esc(message?.body||conversation.subject||"Start a conversation")+"</small></span>"+
        "<small class='ta-muted' style='flex:none'>"+esc(stamp(message?.created_at||conversation.updated_at))+"</small>";
      const more=document.createElement("button");more.className="ta-chat-more";more.type="button";more.setAttribute("aria-label","Chat options");more.dataset.chatOptions=conversation.id;more.textContent="⋮";
      row.append(link,more);area.appendChild(row);
    });
  }
  async function addHomeSettingsButton(){
    const newChat=root.querySelector("button[aria-label='New chat']");if(!newChat||root.querySelector("[data-home-settings]"))return;
    const button=document.createElement("button");button.type="button";button.setAttribute("aria-label","Account settings");button.dataset.homeSettings="1";
    button.style.cssText="width:40px;height:40px;padding:0;border:0;border-radius:50%;background:#f4f1ec;display:grid;place-items:center";
    button.innerHTML=avatarHtml(ownProfile||{display_name:"Me"},36);newChat.parentElement.insertBefore(button,newChat);
  }
  async function loadDiscover(){
    const area=scroll();if(!area)return;await loadDirectory();
    const headings=Array.from(area.querySelectorAll("h2"));
    const categoryHeading=headings.find(x=>x.textContent.trim().toUpperCase()==="CATEGORIES");
    const featuredHeading=headings.find(x=>x.textContent.trim().toUpperCase()==="FEATURED");
    const cityHeading=headings.find(x=>x.textContent.trim().toUpperCase()==="IN YOUR CITY");
    if(categoryHeading?.nextElementSibling)categoryHeading.nextElementSibling.innerHTML=categories.map(category=>{
      const icons={code:"⌘",building:"⌂",store:"▣",utensils:"♨",truck:"⇢",wrench:"⚒",briefcase:"▣",grid:"⠿"};
      return "<button data-category='"+category.id+"' style='border:0;background:none;padding:0'><span style='display:grid;place-items:center;width:50px;height:50px;border-radius:16px;background:#f4f1ec'>"+(icons[category.icon_key]||"✦")+"</span><span style='font-size:11px'>"+esc(category.name)+"</span></button>";
    }).join("");
    const matches=businesses.filter(b=>(!searchTerm||[b.name,b.city,b.tagline,b.description].join(" ").toLowerCase().includes(searchTerm))&&(!window.taCategory||b.category_id===window.taCategory));
    if(featuredHeading){
      let old=featuredHeading.nextElementSibling;if(old&&old.tagName!=="H2")old.remove();
      const strip=document.createElement("div");strip.style.cssText="display:flex;overflow-x:auto;gap:10px";
      strip.innerHTML=matches.slice(0,6).map(businessRow).join("");if(!matches.length)strip.appendChild(empty("No published businesses are available yet."));
      featuredHeading.after(strip);
    }
    if(cityHeading){
      let node=cityHeading.nextElementSibling;while(node&&node.tagName!=="H2"){const next=node.nextElementSibling;node.remove();node=next;}
      const wrap=document.createElement("div");wrap.innerHTML=matches.map(businessRow).join("");if(!matches.length)wrap.appendChild(empty("No matching businesses found."));
      cityHeading.after(wrap);
    }
    const input=area.querySelector("input[placeholder*='Search businesses']");
    if(input&&!input._taBound){input._taBound=true;let timer;input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{searchTerm=input.value.trim().toLowerCase();loadDiscover().catch(error=>toast(error.message));},180);};}
  }
  async function loadChats(){
    const area=scroll();if(!area)return;pruneChatHome();
    if(!user){storyStrip()?.remove();document.getElementById("ta-chat-search-wrap")?.remove();area.replaceChildren(empty("Sign in to access your chats.","Sign in","signin"));return;}
    await getOwnProfile();await addHomeSettingsButton();await renderStories();addChatSearchBar();
    const ownedBusinesses=await get("businesses",{select:"id",owner_id:"eq."+user.id});
    const businessIds=ownedBusinesses.map(item=>item.id);
    const [customerConversations,ownerConversations,blockedByMe,blockedMe,hiddenRows]=await Promise.all([
      get("conversations",{select:"id,business_id,created_by,subject,updated_at,businesses(id,name,owner_id,logo_url)",created_by:"eq."+user.id,order:"updated_at.desc",limit:100}),
      businessIds.length?get("conversations",{select:"id,business_id,created_by,subject,updated_at,businesses(id,name,owner_id,logo_url)",business_id:"in.("+businessIds.join(",")+")",order:"updated_at.desc",limit:100}):Promise.resolve([]),
      get("user_blocks",{select:"blocked_user_id",blocker_id:"eq."+user.id}),
      get("user_blocks",{select:"blocker_id",blocked_user_id:"eq."+user.id}),
      get("conversation_hides",{select:"conversation_id",user_id:"eq."+user.id})
    ]);
    const hidden=new Set(hiddenRows.map(item=>item.conversation_id));
    const blocked=new Set([...blockedByMe.map(item=>item.blocked_user_id),...blockedMe.map(item=>item.blocker_id)]);
    const unique=new Map();[...customerConversations,...ownerConversations].forEach(item=>unique.set(item.id,item));
    const rows=[...unique.values()].filter(item=>{
      if(hidden.has(item.id))return false;
      const other=item.created_by===user.id?item.businesses?.owner_id:item.created_by;
      return !other||!blocked.has(other);
    });
    if(!rows.length){chatEntries=[];conversationCache=new Map();renderChatEntries(area);return;}
    const customerIds=[...new Set(rows.filter(item=>item.created_by!==user.id).map(item=>item.created_by))];
    const customerProfiles=customerIds.length?await get("profiles",{select:"id,display_name,avatar_url",id:"in.("+customerIds.join(",")+")"}):[];
    const contactMap=new Map(customerProfiles.map(profile=>[profile.id,profile]));
    rows.forEach(conversation=>{
      const business=conversation.businesses||{};
      conversation.contactPerson=conversation.created_by===user.id
        ? {display_name:business.name||"Business",avatar_url:business.logo_url,is_business:true}
        : (contactMap.get(conversation.created_by)||{display_name:"Account"});
    });
    conversationCache=new Map(rows.map(item=>[item.id,item]));
    const ids=rows.map(item=>item.id);
    const messages=await get("messages",{select:"id,conversation_id,body,created_at",conversation_id:"in.("+ids.join(",")+")",order:"created_at.desc",limit:1500});
    const latest=new Map();messages.forEach(message=>{if(!latest.has(message.conversation_id))latest.set(message.conversation_id,message);});
    chatEntries=rows.map(conversation=>({conversation,person:conversation.contactPerson,message:latest.get(conversation.id)}))
      .sort((a,b)=>new Date(b.message?.created_at||b.conversation.updated_at)-new Date(a.message?.created_at||a.conversation.updated_at));
    renderChatEntries(area);
  }
  async function startChat(){
    if(!requireUser())return;await loadDirectory();
    if(!businesses.length){toast("No published businesses to contact yet.");return;}
    modal("Start a new chat","Choose a business to contact.",[
      {name:"business_id",label:"Business",type:"select",options:businesses.map(b=>({value:b.id,label:b.name}))},
      {name:"subject",label:"Message",placeholder:"What do you need?"}
    ],async values=>{
      const findExisting=()=>get("conversations",{select:"id",business_id:"eq."+values.business_id,created_by:"eq."+user.id,limit:1});
      const existing=await findExisting();if(existing[0]){location.href="Chat.dc.html?conversation="+existing[0].id;return;}
      try{
        const created=await insert("conversations",{business_id:values.business_id,created_by:user.id,subject:values.subject||null});
        location.href="Chat.dc.html?conversation="+created[0].id;
      }catch(error){
        if(/409|duplicate|unique/i.test(error.message)){const retry=await findExisting();if(retry[0]){location.href="Chat.dc.html?conversation="+retry[0].id;return;}}
        throw error;
      }
    });
  }
  async function loadChat(silent=false){
    const area=scroll(),input=document.querySelector("input[placeholder='Message']");
    if(!area||chatBusy)return;
    if(!user||!conversationId){area.replaceChildren(empty("Sign in and open a conversation to send messages.","Sign in","signin"));return;}
    chatBusy=true;
    try{
      if(!activeConversation){
        activeConversation=(await get("conversations",{select:"id,business_id,created_by,updated_at,businesses(id,name,owner_id,logo_url)",id:"eq."+conversationId,limit:1}))[0];
        if(!activeConversation){area.replaceChildren(empty("Conversation unavailable."));return;}
        activeConversation.contactPerson=activeConversation.created_by===user.id
          ? {display_name:activeConversation.businesses?.name||"Business",avatar_url:activeConversation.businesses?.logo_url,is_business:true}
          : ((await get("profiles",{select:"id,display_name,avatar_url",id:"eq."+activeConversation.created_by,limit:1}))[0]||{display_name:"Customer"});
        const header=Array.from(root.children).find(node=>node.tagName==="DIV"&&(node.querySelector("button[aria-label='Video call']")||node.querySelector("button[aria-label='Call']")));
        if(header){
          const profileLink=Array.from(header.querySelectorAll("a")).find(node=>node.getAttribute("href")?.includes("Profile.dc.html"));
          if(profileLink){profileLink.href="Profile.dc.html?business="+activeConversation.business_id;profileLink.innerHTML=avatarHtml(activeConversation.contactPerson,44)+
            "<span style='min-width:0'><b style='display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>"+esc(activeConversation.contactPerson.display_name||"Business chat")+"</b><small style='color:#777067;font-size:11px'>"+(activeConversation.created_by===user.id?"Business profile":"Contact")+"</small></span>";}
          header.querySelectorAll("button[aria-label='Video call'],button[aria-label='Call']").forEach(button=>button.remove());
          const more=document.createElement("button");more.type="button";more.setAttribute("aria-label","Chat options");more.dataset.chatHeaderOptions="1";
          more.style.cssText="width:38px;height:38px;border:0;border-radius:50%;background:#f4f1ec;font-size:22px;color:#171717";more.textContent="⋮";header.appendChild(more);
        }
        Array.from(root.children).forEach(node=>{
          if(node===area||node.tagName!=="DIV")return;
          if(node.textContent.includes("Request a site visit")||node.querySelector("button[aria-label='Attach file, catalog item or order']"))node.remove();
        });
        const messageInput=root.querySelector("input[placeholder='Message']");const composer=messageInput?.closest("label")?.parentElement||messageInput?.parentElement?.parentElement;
        if(composer){
          composer.querySelectorAll("button[aria-label='Attach file, catalog item or order'],button[aria-label='Camera'],button[aria-label='Record voice note']").forEach(button=>button.remove());
          if(!composer.querySelector("[data-send-message]")){
            const send=document.createElement("button");send.type="button";send.dataset.sendMessage="1";send.textContent="➤";
            send.style.cssText="width:44px;height:44px;border:0;border-radius:50%;background:#141414;color:#f26b1d;font-size:20px;flex:none";composer.appendChild(send);
          }
        }
      }
      const rows=await get("messages",{select:"id,body,sender_id,created_at",conversation_id:"eq."+conversationId,order:"created_at.asc",limit:200});
      if(!silent){area.replaceChildren();area.dataset.loaded="true";}
      if(!rows.length&&!area.children.length)area.appendChild(empty("This is the beginning of your conversation."));
      const existing=new Set(Array.from(area.querySelectorAll("[data-message-id]")).map(node=>node.dataset.messageId));
      rows.forEach(message=>{
        if(existing.has(message.id))return;
        const mine=message.sender_id===user.id,bubble=document.createElement("div");bubble.dataset.messageId=message.id;
        bubble.style.cssText="align-self:"+(mine?"flex-end":"flex-start")+";max-width:82%;padding:10px 14px;border-radius:"+(mine?"18px 18px 6px 18px":"18px 18px 18px 6px")+";background:"+(mine?"#141414":"#fff")+";color:"+(mine?"#fff":"#141414")+";font-size:14px;margin:4px 0;white-space:pre-wrap;box-shadow:0 1px 4px #0000000a";
        bubble.innerHTML=esc(message.body)+"<div style='font-size:10px;text-align:right;margin-top:4px;color:"+(mine?"#d9d3c8":"#777067")+"'>"+esc(stamp(message.created_at))+"</div>";
        area.querySelector(".ta-empty")?.remove();area.appendChild(bubble);
      });
      const nearBottom=area.scrollHeight-area.scrollTop-area.clientHeight<120;if(!silent||nearBottom)area.scrollTop=area.scrollHeight;
      if(input&&!input._taBound){
        input._taBound=true;
        const send=async()=>{
          const body=input.value.trim();if(!body)return;input.value="";
          const button=root.querySelector("[data-send-message]");if(button)button.disabled=true;
          try{await insert("messages",{conversation_id:conversationId,sender_id:user.id,body});await loadChat(true);}
          catch(error){toast(error.message);input.value=body;}
          finally{if(button)button.disabled=false;input.focus();}
        };
        input.onkeydown=event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();send();}};
        root.querySelector("[data-send-message]")?.addEventListener("click",send);
      }
      if(!window.taChatPoll){
        const poll=async()=>{window.taChatPoll=null;if(document.visibilityState==="visible"&&page==="Chat.dc.html")await loadChat(true).catch(()=>{});if(page==="Chat.dc.html")window.taChatPoll=setTimeout(poll,15000);};
        window.taChatPoll=setTimeout(poll,15000);
        window.addEventListener("pagehide",()=>{clearTimeout(window.taChatPoll);window.taChatPoll=null;},{once:true});
      }
    }catch(error){if(!silent)area.replaceChildren(empty(error.message||"Unable to load this conversation."));else console.warn("Chat refresh:",error);}
    finally{chatBusy=false;}
  }
  async function hideConversation(id){
    if(!requireUser())return;
    const existing=await get("conversation_hides",{select:"conversation_id",user_id:"eq."+user.id,conversation_id:"eq."+id,limit:1});
    if(!existing.length)await insert("conversation_hides",{user_id:user.id,conversation_id:id});
    toast("Chat removed from your list.");await loadChats();
  }
  async function setBlocked(userId,shouldBlock){
    if(!requireUser()||!userId||userId===user.id)return;
    if(shouldBlock){
      const exists=await get("user_blocks",{select:"blocked_user_id",blocker_id:"eq."+user.id,blocked_user_id:"eq."+userId,limit:1});
      if(!exists.length)await insert("user_blocks",{blocker_id:user.id,blocked_user_id:userId});
    }else await remove("user_blocks",{blocker_id:"eq."+user.id,blocked_user_id:"eq."+userId});
  }
  async function openChatActions(conversation){
    if(!conversation)return;
    const otherUserId=conversation.created_by===user.id?conversation.businesses?.owner_id:conversation.created_by;
    const ownBlock=otherUserId?(await get("user_blocks",{select:"blocked_user_id",blocker_id:"eq."+user.id,blocked_user_id:"eq."+otherUserId,limit:1})).length>0:false;
    const overlay=document.createElement("div");overlay.className="ta-sheet";
    overlay.innerHTML="<div class='ta-sheet-panel'><b style='font-size:18px'>"+esc(conversation.contactPerson?.display_name||conversation.businesses?.name||"Chat options")+"</b>"+
      "<button class='ta-sheet-action' data-chat-do='profile'>View business profile</button>"+
      (otherUserId&&otherUserId!==user.id?"<button class='ta-sheet-action' data-chat-do='block'>"+(ownBlock?"Unblock contact":"Block contact")+"</button>":"")+
      "<button class='ta-sheet-action' data-chat-do='delete' style='color:#b42318'>Delete chat for me</button>"+
      "<button class='ta-secondary' data-chat-do='close'>Close</button></div>";
    document.body.appendChild(overlay);
    overlay.addEventListener("click",async event=>{
      if(event.target===overlay||event.target.closest("[data-chat-do='close']")){overlay.remove();return;}
      const action=event.target.closest("[data-chat-do]")?.dataset.chatDo;if(!action)return;
      try{
        if(action==="profile"){location.href="Profile.dc.html?business="+conversation.business_id;return;}
        if(action==="block"){await setBlocked(otherUserId,!ownBlock);overlay.remove();toast(ownBlock?"Contact unblocked.":"Contact blocked.");await loadChats();return;}
        if(action==="delete"){overlay.remove();await hideConversation(conversation.id);if(page==="Chat.dc.html")location.href="Main.dc.html";return;}
      }catch(error){toast(error.message);}
    });
  }
  async function openBlockedContacts(){
    if(!requireUser())return;
    const rows=await get("user_blocks",{select:"blocked_user_id,created_at",blocker_id:"eq."+user.id,order:"created_at.desc"});
    const ids=rows.map(row=>row.blocked_user_id),people=ids.length?await get("profiles",{select:"id,display_name,avatar_url",id:"in.("+ids.join(",")+")"}):[];
    const byId=new Map(people.map(person=>[person.id,person]));
    const overlay=document.createElement("div");overlay.className="ta-sheet";
    overlay.innerHTML="<div class='ta-sheet-panel'><b style='font-size:18px'>Blocked contacts</b><div id='ta-blocked-list'></div><button class='ta-secondary' id='ta-blocked-close'>Close</button></div>";
    const list=overlay.querySelector("#ta-blocked-list");
    if(!rows.length)list.innerHTML="<div class='ta-empty'>You haven't blocked anyone.</div>";
    rows.forEach(row=>{
      const person=byId.get(row.blocked_user_id)||{display_name:"Blocked contact"},item=document.createElement("div");item.className="ta-sheet-row";
      item.innerHTML=avatarHtml(person,42)+"<span style='flex:1;font-weight:600'>"+esc(person.display_name||"Contact")+"</span><button class='ta-action' data-unblock='"+row.blocked_user_id+"'>Unblock</button>";
      list.appendChild(item);
    });
    overlay.querySelector("#ta-blocked-close").onclick=()=>overlay.remove();
    list.addEventListener("click",async event=>{const button=event.target.closest("[data-unblock]");if(!button)return;try{await setBlocked(button.dataset.unblock,false);button.closest(".ta-sheet-row").remove();toast("Contact unblocked.");}catch(error){toast(error.message);}});
    document.body.appendChild(overlay);
  }
  async function openSettings(){
    if(!requireUser())return;
    const profile=await getOwnProfile();
    const overlay=document.createElement("div");overlay.className="ta-sheet";
    overlay.innerHTML="<div class='ta-sheet-panel'><div style='display:flex;align-items:center;justify-content:space-between'><b style='font-size:19px'>Profile & settings</b><button id='ta-settings-close' style='border:0;background:transparent;font-size:24px'>×</button></div>"+
      "<div style='display:flex;flex-direction:column;align-items:center;padding:18px 0 8px'><button id='ta-change-dp' style='border:0;background:transparent;padding:0'>"+avatarHtml(profile,84)+"</button><small style='color:#777067;margin-top:8px'>Tap photo to change DP</small></div>"+
      "<label class='ta-label'>Your name</label><input id='ta-profile-name' class='ta-field' maxlength='80' value='"+esc(profile.display_name||"")+"'>"+
      "<label class='ta-label'>City</label><input id='ta-profile-city' class='ta-field' maxlength='80' value='"+esc(profile.city||"")+"'>"+
      "<button class='ta-primary' id='ta-profile-save'>Save profile</button><button class='ta-sheet-action' id='ta-open-blocked'>Blocked contacts</button>"+
      "<button class='ta-sheet-action' id='ta-account-signout' style='color:#b42318'>Log out</button></div>";
    document.body.appendChild(overlay);
    overlay.querySelector("#ta-settings-close").onclick=()=>overlay.remove();
    overlay.addEventListener("click",event=>{if(event.target===overlay)overlay.remove();});
    overlay.querySelector("#ta-change-dp").onclick=()=>{
      const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.style.display="none";document.body.appendChild(picker);
      picker.onchange=async()=>{const file=picker.files&&picker.files[0];picker.remove();if(!file)return;try{
        const url=await uploadUserMedia(file,"avatars");
        const updated=await update("profiles",{id:"eq."+user.id},{avatar_url:url});
        if(!updated.length)await insert("profiles",{id:user.id,display_name:profile.display_name,city:profile.city,avatar_url:url});
        await getOwnProfile();await addHomeSettingsButton();await renderStories();
        overlay.querySelector("#ta-change-dp").innerHTML=avatarHtml(ownProfile,84);toast("Profile photo updated.");
      }catch(error){toast(error.message);}};
      picker.click();
    };
    overlay.querySelector("#ta-profile-save").onclick=async()=>{
      const button=overlay.querySelector("#ta-profile-save");button.disabled=true;
      try{
        const values={id:user.id,display_name:overlay.querySelector("#ta-profile-name").value.trim(),city:overlay.querySelector("#ta-profile-city").value.trim()||null};
        if(!values.display_name)throw Error("Please enter your name.");
        const updated=await update("profiles",{id:"eq."+user.id},values);if(!updated.length)await insert("profiles",values);
        await getOwnProfile();await addHomeSettingsButton();await renderStories();toast("Profile saved.");overlay.remove();
      }catch(error){toast(error.message);button.disabled=false;}
    };
    overlay.querySelector("#ta-open-blocked").onclick=()=>{overlay.remove();openBlockedContacts().catch(error=>toast(error.message));};
    overlay.querySelector("#ta-account-signout").onclick=async()=>{
      try{await fetch(SB+"/auth/v1/logout",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+session.access_token}});}catch{}
      saveSession(null);ownProfile=null;location.href="Main.dc.html";
    };
  }
  async function loadGroups(){
    const area=scroll();if(!area||!user)return;
    const [groups,members]=await Promise.all([
      get("business_groups",{select:"id,name,description,avatar_url,created_by,is_private,created_at",order:"created_at.desc"}),
      get("group_members",{select:"group_id",user_id:"eq."+user.id})
    ]);
    const creatorIds=[...new Set(groups.map(group=>group.created_by))];
    const creators=creatorIds.length?await get("profiles",{select:"id,display_name,avatar_url",id:"in.("+creatorIds.join(",")+")"}):[];
    const people=new Map(creators.map(person=>[person.id,person]));
    const joined=new Set(members.map(x=>x.group_id)),headings=Array.from(area.querySelectorAll("h2")),
      mine=headings.find(x=>x.textContent.toUpperCase().includes("YOUR GROUPS")),
      join=headings.find(x=>x.textContent.toUpperCase().includes("COMMUNITIES")),own=[],publicGroups=[];
    groups.forEach(group=>{
      const member=joined.has(group.id)||group.created_by===user.id,creator=people.get(group.created_by)||{display_name:"Member"};
      const html="<div class='ta-card'>"+avatarHtml({...group,is_group:true},46)+
        "<span style='flex:1;min-width:0'><b style='display:block'>"+esc(group.name)+"</b><small class='ta-muted' style='display:block'>"+esc(group.description||"")+"</small><small class='ta-muted' style='display:block'>Created by "+esc(creator.display_name||"Member")+"</small></span>"+
        (member?"<small>Joined</small>":"<button class='ta-action' data-action='join' data-id='"+group.id+"'>Join</button>")+"</div>";
      (member?own:publicGroups).push(html);
    });
    if(mine){let node=mine.nextElementSibling;while(node&&node!==join){const next=node.nextElementSibling;node.remove();node=next;}const wrap=document.createElement("div");wrap.innerHTML=own.join("")||"<div class='ta-empty'>No joined groups yet.</div>";mine.after(wrap);}
    if(join){let node=join.nextElementSibling;while(node){const next=node.nextElementSibling;node.remove();node=next;}const wrap=document.createElement("div");wrap.innerHTML=publicGroups.join("")||"<div class='ta-empty'>No public communities available yet.</div>";join.after(wrap);}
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
  async function openBusinessConversation(business){
    if(!requireUser())return;
    if(!business)throw Error("Business profile not found.");
    if(business.owner_id===user.id){location.href="Main.dc.html";return;}
    const existing=await get("conversations",{select:"id",business_id:"eq."+business.id,created_by:"eq."+user.id,limit:1});
    if(existing[0]){location.href="Chat.dc.html?conversation="+existing[0].id;return;}
    try{
      const created=await insert("conversations",{business_id:business.id,created_by:user.id,subject:null});
      location.href="Chat.dc.html?conversation="+created[0].id;
    }catch(error){
      if(/409|duplicate|unique/i.test(error.message)){
        const retry=await get("conversations",{select:"id",business_id:"eq."+business.id,created_by:"eq."+user.id,limit:1});
        if(retry[0]){location.href="Chat.dc.html?conversation="+retry[0].id;return;}
      }
      throw error;
    }
  }
  async function shareBusinessProfile(business){
    const url=location.href;
    try{
      if(navigator.share){await navigator.share({title:business.name,text:business.tagline||business.description||"Business profile",url});return;}
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast("Business profile link copied.");return;}
      const field=document.createElement("textarea");field.value=url;document.body.appendChild(field);field.select();
      const copied=document.execCommand("copy");field.remove();if(!copied)throw Error("Could not copy the link.");
      toast("Business profile link copied.");
    }catch(error){if(error.name!=="AbortError")toast(error.message||"Could not share profile.");}
  }
  async function editBusiness(business){
    if(!requireUser()||business.owner_id!==user.id)return;
    modal("Edit business profile","Update the information customers see.",[
      {name:"name",label:"Business name",required:true},{name:"tagline",label:"Short description"},
      {name:"city",label:"City"},{name:"state",label:"State"},{name:"description",label:"About your business",type:"textarea"}
    ],async values=>{
      await update("businesses",{id:"eq."+business.id,owner_id:"eq."+user.id},{name:values.name,tagline:values.tagline||null,city:values.city||null,state:values.state||null,description:values.description||null});
      toast("Business profile updated.");await loadProfile();
    });
    const form=document.getElementById("ta-form");
    ["name","tagline","city","state","description"].forEach(key=>{const field=form?.querySelector("[name='"+key+"']");if(field)field.value=business[key]||"";});
  }
  async function changeBusinessLogo(business){
    if(!requireUser()||business.owner_id!==user.id)return;
    const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.style.display="none";document.body.appendChild(picker);
    picker.onchange=async()=>{const file=picker.files&&picker.files[0];picker.remove();if(!file)return;try{
      const url=await uploadUserMedia(file,"business-avatars");await update("businesses",{id:"eq."+business.id,owner_id:"eq."+user.id},{logo_url:url});
      toast("Business photo updated.");await loadProfile();
    }catch(error){toast(error.message);}};
    picker.click();
  }
  async function rateBusiness(business){
    if(!requireUser())return;if(business.owner_id===user.id){toast("You can't rate your own business.");return;}
    const current=(await get("reviews",{select:"id,rating,body",business_id:"eq."+business.id,author_id:"eq."+user.id,limit:1}))[0];
    modal("Rate this business","Share an honest rating based on your experience.",[
      {name:"rating",label:"Rating",type:"select",options:[1,2,3,4,5].map(n=>({value:String(n),label:n+" star"+(n===1?"":"s")}))},
      {name:"body",label:"Review (optional)",type:"textarea",placeholder:"Your experience"}
    ],async values=>{
      const payload={business_id:business.id,author_id:user.id,rating:Number(values.rating),body:values.body||null};
      if(current)await update("reviews",{id:"eq."+current.id},payload);else await insert("reviews",payload);
      toast("Thank you for your review.");await loadProfile();
    });
    const rating=document.querySelector("#ta-form [name='rating']");if(rating)rating.value=String(current?.rating||5);
    const body=document.querySelector("#ta-form [name='body']");if(body)body.value=current?.body||"";
  }
  async function loadProfile(){
    const area=scroll();if(!area)return;
    const rows=businessId?await get("businesses",{select:"*",id:"eq."+businessId,limit:1}):user?await get("businesses",{select:"*",owner_id:"eq."+user.id,limit:1}):[];
    const business=rows[0];activeBusiness=business||null;
    if(!business){area.replaceChildren(empty("No business profile found for this account.",user?"Create business profile":"Sign in",user?"create-business":"signin"));return;}
    const logoSvg=area.querySelector("svg[aria-label='SSRAY Global logo']");
    if(logoSvg){const holder=logoSvg.parentElement;holder.innerHTML=avatarHtml(business,80);holder.style.borderRadius="26px";holder.style.overflow="hidden";}
    Array.from(area.querySelectorAll("*")).filter(x=>!x.children.length).forEach(node=>{
      if(node.textContent.trim()==="SSRAY Global Private Limited")node.textContent=business.name;
      if(node.textContent.trim()==="Facility management, manpower and IT services")node.textContent=business.tagline||"Business profile";
      if(node.textContent.trim()==="[CITY, STATE]")node.textContent=[business.city,business.state].filter(Boolean).join(", ");
    });
    const aboutHeading=area.querySelector("#about");
    const aboutCopy=aboutHeading?.nextElementSibling;
    if(aboutCopy&&aboutCopy.tagName==="P")aboutCopy.textContent=business.description||business.tagline||"No business description added yet.";
    const removeSection=(headingText)=>{
      const heading=Array.from(area.querySelectorAll("h2")).find(node=>node.textContent.trim().toLowerCase()===headingText);
      if(heading){heading.nextElementSibling?.remove();heading.remove();}
    };
    removeSection("services");
    removeSection("business hours");
    const callLabel=Array.from(area.querySelectorAll("*")).find(node=>!node.children.length&&node.textContent.trim()==="Call");
    if(callLabel)callLabel.parentElement?.remove();
    const messageLink=Array.from(area.querySelectorAll("a")).find(node=>node.getAttribute("href")==="Chat.dc.html");
    if(messageLink){messageLink.dataset.businessMessage="1";messageLink.href="#message";}
    const shareLabel=Array.from(area.querySelectorAll("*")).find(node=>!node.children.length&&node.textContent.trim()==="Share");
    if(shareLabel){shareLabel.parentElement.dataset.businessShare="1";shareLabel.parentElement.setAttribute("role","button");shareLabel.parentElement.setAttribute("tabindex","0");}
    const owner=user?.id===business.owner_id;
    const trustPanel=Array.from(area.querySelectorAll("div")).find(node=>node.textContent.includes("Registered company, verified"));
    if(trustPanel&&business.verification_status!=="verified")trustPanel.remove();
    else if(trustPanel){const title=trustPanel.querySelector("div div");if(title)title.textContent="Business verification completed";const detail=trustPanel.querySelector("div div + div");if(detail)detail.textContent="This business has completed the platform verification process.";}
    const stats=Array.from(area.querySelectorAll("div")).find(node=>node.textContent.includes("Within an hour")&&node.textContent.includes("[YEAR]"));
    if(stats)stats.querySelectorAll(":scope > div").forEach(cell=>{
      if(cell.textContent.includes("Replies")||cell.textContent.includes("Serves"))cell.remove();
      else if(cell.textContent.includes("[YEAR]")){const value=cell.querySelector("div:last-child");if(value)value.textContent=new Date(business.created_at).getFullYear();}
    });
    const oldTools=area.querySelector("#ta-business-tools");oldTools?.remove();
    const tools=document.createElement("div");tools.id="ta-business-tools";tools.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0";
    if(owner)tools.innerHTML="<button class='ta-action' data-business-photo='1'>Change business DP</button><button class='ta-secondary' data-business-edit='1'>Edit profile</button>";
    else if(user)tools.innerHTML="<button class='ta-action' data-rate-business='1'>Rate business</button><button class='ta-secondary' data-business-block='1'>Block business</button>";
    const first=area.querySelector("h2");if(first)first.before(tools);else area.prepend(tools);
    const heading=Array.from(area.querySelectorAll("h2")).find(x=>x.textContent.trim().toLowerCase()==="catalog");
    if(heading){
      const items=await get("catalog_items",{select:"id,name,item_type,description,price",business_id:"eq."+business.id,is_active:"eq.true"});
      let node=heading.nextElementSibling;while(node&&node.tagName!=="H2"){const next=node.nextElementSibling;node.remove();node=next;}
      const wrap=document.createElement("div");
      wrap.innerHTML=items.length?items.map(item=>"<div class='ta-card'><span style='flex:1'><b>"+esc(item.name)+"</b><small class='ta-muted' style='display:block'>"+esc(item.description||item.item_type)+"</small></span><b>"+(item.price==null?"Ask for price":"₹"+Number(item.price).toLocaleString("en-IN"))+"</b></div>").join(""):"<div class='ta-muted'>No products or services added yet.</div>";
      heading.after(wrap);
      if(owner){const button=document.createElement("button");button.className="ta-action";button.textContent="Add item";button.onclick=addCatalogItem;wrap.appendChild(button);}
    }
    const reviewsHeading=Array.from(area.querySelectorAll("h2")).find(x=>x.textContent.trim().toLowerCase()==="reviews");
    if(reviewsHeading){
      let node=reviewsHeading.nextElementSibling;while(node){const next=node.nextElementSibling;node.remove();node=next;}
      const reviews=await get("reviews",{select:"id,author_id,rating,body,created_at",business_id:"eq."+business.id,order:"created_at.desc",limit:50});
      const userIds=[...new Set(reviews.map(item=>item.author_id))];
      const people=userIds.length?await get("profiles",{select:"id,display_name,avatar_url",id:"in.("+userIds.join(",")+")"}):[];
      const map=new Map(people.map(person=>[person.id,person]));
      const average=reviews.length?(reviews.reduce((sum,item)=>sum+item.rating,0)/reviews.length).toFixed(1):"—";
      const ratingPlaceholder=Array.from(area.querySelectorAll("*")).find(node=>!node.children.length&&node.textContent.includes("[RATING] from customers"));
      if(ratingPlaceholder){
        ratingPlaceholder.textContent=reviews.length?average+" from "+reviews.length+" customer reviews":"No reviews yet";
        const ratingRow=ratingPlaceholder.parentElement;
        if(ratingRow){ratingRow.setAttribute("aria-label",reviews.length?"Average customer rating "+average+" out of 5":"No customer ratings yet");ratingRow.querySelectorAll("svg").forEach((star,index)=>star.style.opacity=reviews.length?(index<Math.round(Number(average))?"1":".18"):".18");}
      }
      const summary=document.createElement("div");summary.style.cssText="display:flex;align-items:center;gap:8px;padding:10px 0 4px";
      summary.innerHTML="<b style='font-size:24px'>"+average+"</b><span class='ta-stars'>★★★★★</span><small class='ta-muted'>"+reviews.length+" review"+(reviews.length===1?"":"s")+"</small>";
      reviewsHeading.after(summary);
      if(!reviews.length){const note=document.createElement("div");note.className="ta-muted";note.style.padding="12px 0";note.textContent="No reviews yet.";summary.after(note);}
      reviews.forEach(review=>{
        const person=map.get(review.author_id)||{display_name:"Customer"},card=document.createElement("div");card.className="ta-review";
        card.innerHTML="<div style='display:flex;align-items:center;gap:10px'>"+avatarHtml(person,36)+"<span style='flex:1'><b>"+esc(person.display_name||"Customer")+"</b><small class='ta-muted' style='display:block'>"+esc(new Date(review.created_at).toLocaleDateString())+"</small></span><span class='ta-stars'>"+("★".repeat(review.rating))+"</span></div>"+
          (review.body?"<p style='margin:8px 0 0;color:#4f4a43;font-size:13px;line-height:1.5'>"+esc(review.body)+"</p>":"");
        reviewsHeading.parentElement.insertBefore(card,reviewsHeading.nextElementSibling);
      });
    }
  }
  async function addCatalogItem(){
    if(!requireUser())return;const owned=await get("businesses",{select:"id,name",owner_id:"eq."+user.id});if(!owned.length){await createBusiness();return;}
    modal("Add a product or service","Add a real item to your catalogue.",[{name:"business_id",label:"Business",type:"select",options:owned.map(b=>({value:b.id,label:b.name}))},{name:"item_type",label:"Type",type:"select",options:[{value:"service",label:"Service"},{value:"product",label:"Product"}]},{name:"name",label:"Name",required:true},{name:"description",label:"Description",type:"textarea"},{name:"price",label:"Price (INR)",type:"number",min:"0",step:"0.01"}],async values=>{await insert("catalog_items",{business_id:values.business_id,item_type:values.item_type,name:values.name,description:values.description||null,price:values.price?Number(values.price):null});toast("Catalogue item saved.");if(page==="Profile.dc.html")await loadProfile();});
  }
  function bindActions(){
    document.addEventListener("click",async event=>{
      const category=event.target.closest("[data-category]");
      if(category){window.taCategory=window.taCategory===category.dataset.category?null:category.dataset.category;await loadDiscover();return;}
      const action=event.target.closest("[data-action]");
      if(action){try{
        if(action.dataset.action==="signin")auth("signin");
        else if(action.dataset.action==="discover")location.href="Discover.dc.html";
        else if(action.dataset.action==="create-business")await createBusiness();
        else if(action.dataset.action==="join"&&requireUser()){await insert("group_members",{group_id:action.dataset.id,user_id:user.id});await loadGroups();}
      }catch(error){toast(error.message);}return;}
      if(event.target.closest("[data-home-settings]")){openSettings().catch(error=>toast(error.message));return;}
      if(event.target.closest("button[aria-label='New chat']")){startChat().catch(error=>toast(error.message));return;}
      const chatOptions=event.target.closest("[data-chat-options]");
      if(chatOptions){openChatActions(conversationCache.get(chatOptions.dataset.chatOptions)).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-chat-header-options]")){openChatActions(activeConversation).catch(error=>toast(error.message));return;}
      if(event.target.closest("button[aria-label='Edit profile']")){if(activeBusiness)editBusiness(activeBusiness).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-business-message]")){event.preventDefault();if(activeBusiness)openBusinessConversation(activeBusiness).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-business-share]")){if(activeBusiness)shareBusinessProfile(activeBusiness).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-business-photo]")){if(activeBusiness)changeBusinessLogo(activeBusiness).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-business-edit]")){if(activeBusiness)editBusiness(activeBusiness).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-rate-business]")){if(activeBusiness)rateBusiness(activeBusiness).catch(error=>toast(error.message));return;}
      if(event.target.closest("[data-business-block]")){
        if(activeBusiness?.owner_id){await setBlocked(activeBusiness.owner_id,true);toast("Business blocked.");history.back();}return;
      }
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