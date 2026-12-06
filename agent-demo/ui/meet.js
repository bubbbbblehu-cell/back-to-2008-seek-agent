(() => {
  const panel=document.querySelector('#meet-panel'), content=document.querySelector('#meet-content');
  const mode=document.querySelector('#meet-mode');
  const key='slide-participant';
  let token=sessionStorage.getItem(key), busy=false;
  function element(tag,text) {
    const node=document.createElement(tag);
    if (text) node.textContent=text;
    return node;
  }
  function button(label,fn) {
    const b=element('button',label);
    b.type='button'; b.className='secondary'; b.onclick=fn;
    content.append(b);
    return b;
  }
  function form() {
    content.replaceChildren();
    const label=element('label','你还记得滑梯旁的什么？');
    const note=element('textarea'); note.maxLength=500; label.append(note);
    const consent=element('label');
    const check=element('input'); check.type='checkbox';
    consent.append(check,' 我愿意让向导用这句回忆寻找有共同细节的访客。对方只会看到共同细节。');
    content.append(label,element('br'),consent,element('p','请只写场景，不留姓名或联系方式。有模型时会将这句话交给模型判断。'));
    const join=button('留下纸条并参与',()=>send('join',{memory:note.value,optIn:check.checked}));
    function enable(){join.disabled=!check.checked || !note.value.trim()}
    check.onchange=note.oninput=enable; enable();
  }
  function draw(body) {
    if (body.state==='left') {sessionStorage.removeItem(key);token=null;return form();}
    content.replaceChildren(element('p',body.question||body.message));
    if (body.state==='ask') {
      for (const [label,answer] of [['记得有','yes'],['不是','no'],['记不清','unsure']])
        button(label,()=>send('answer',{answer}));
    }
    if (body.icebreaker) content.append(element('p','你可以这样开口：“'+body.icebreaker+'”'));
    if (body.state==='suggest') button('我愿意连接',()=>send('agree',{proposal:body.proposal}));
    if (body.state==='waiting_consent') content.append(element('p','你已愿意，等待另一位自己选择。'));
    if (body.state==='connected') content.append(element('p','双方都愿意了。'+body.activity));
    button('刷新进展',()=>send('search'));
    button('撤回并退出',()=>send('leave'));
  }
  async function send(action,extra={}) {
    if (busy) return;
    busy=true;
    try {
      const headers={'Content-Type':'application/json'};
      if (token) headers.Authorization='Bearer '+token;
      const r=await fetch('/api/meet',{method:'POST',headers,body:JSON.stringify({action,...extra})});
      const body=await r.json();
      mode.textContent=r.headers.get('X-Meet-Mode')==='live'?'模型判断 · 会话仅保存在服务内存':'规则模拟（mock）· 会话仅保存在服务内存';
      if (r.status===401) return draw({state:'left'});
      if (!r.ok) throw Error(body.message);
      if (body.token) {token=body.token;sessionStorage.setItem(key,token);}
      draw(body);
    } catch(error) {content.append(element('p',error.message||'未能提交，请重试。'));}
    finally {busy=false;}
  }
  window.showMeet=visible=>{
    panel.hidden=!visible;
    if (visible) {if (token) send('status'); else form();}
  };
})();
