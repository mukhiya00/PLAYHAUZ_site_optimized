
/**
 * PLAYHAUZ booking flow (client-side only)
 * - Inspired by the reference flow the user shared.
 * - No "private" wording is used.
 * - Prices are set to 000 by default (editable in CONFIG).
 */

const CONFIG = {
  basePrice: 0,
  currency: "₹",
  steps: [
    { id: "details", label: "Basic Details" },
    { id: "occasion", label: "Occasion" },
    { id: "cake", label: "Cake" },
    { id: "addons", label: "Add-ons" },
    { id: "entry", label: "Entry" },
    { id: "payment", label: "Payment" },
  ],
  // Only 2 options here as requested (celebration choose)
  celebrationOccasions: [
    { id: "birthday", title: "Birthday", desc: "Cake + decor options", img: "assets/birthday.webp" },
    { id: "romantic", title: "Romantic Date", desc: "Candlelight vibe", img: "assets/candle.webp" },
  ],
  // Gaming has duration selection + add food + can celebrate while gaming
  gamingDurations: [
    { id: "1h", title: "1 Hour", price: 0, desc: "Quick session" },
    { id: "2h", title: "2 Hours", price: 0, desc: "Most popular" },
    { id: "3h", title: "3 Hours", price: 0, desc: "Long play" },
  ],
  cakes: [
    { id: "cake_basic", title: "Cake", price: 0, desc: "Add a cake", img: "assets/birthday.webp" },
    { id: "cake_none", title: "No Cake", price: 0, desc: "Skip cake", img: "assets/candle.webp" },
  ],
  addons: [
    { id: "decor", title: "Decoration", price: 0, desc: "Neon + balloons", img: "assets/birthday.webp" },
    { id: "gift", title: "Gift", price: 0, desc: "Surprise gift add-on", img: "assets/ent_entry.webp" },
    { id: "food", title: "Food", price: 0, desc: "Snacks & drinks", img: "assets/cinema_char.webp" },
  ],
  // Entry has 3 options (as requested), including kid-car entry
  entryOptions: [
    { id: "walk", title: "Grand Entry Walk", price: 0, desc: "Entry walkway + smoke", img: "assets/ent_entry.webp" },
    { id: "car_kid", title: "Car Entry (Kid)", price: 0, desc: "Kid arrives by car", img: "assets/entry_car.webp" },
    { id: "normal", title: "Normal Entry", price: 0, desc: "Standard entry", img: "assets/cinema_room1.webp" },
  ],
  paymentNote: "Prices are 000 for now. You can later connect payment gateway or WhatsApp confirmation."
};

const STORAGE_KEY = "playhauz_booking_v1";

const state = {
  flow: "celebration",  // celebration | gaming | cinema | entertainment
  stepIndex: 0,
  details: { name: "", phone: "", city: "", date: "", notes: "" },
  occasion: null,
  gamingDuration: null,
  cake: null,
  addons: new Set(),
  entry: null,
};

function save() {
  const payload = {
    ...state,
    addons: Array.from(state.addons),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    Object.assign(state, parsed);
    state.addons = new Set(parsed.addons || []);
  } catch {}
}

function money(n){
  const v = Number(n || 0);
  return `${CONFIG.currency}${v}`;
}

function el(tag, attrs={}, ...kids){
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k,v])=>{
    if (k === "class") node.className = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  });
  kids.flat().forEach(k=>{
    if (k === null || k === undefined) return;
    node.appendChild(typeof k === "string" ? document.createTextNode(k) : k);
  });
  return node;
}

function setFlow(flow){
  state.flow = flow;
  // Occasion resets when switching flow
  state.occasion = null;
  state.gamingDuration = null;
  state.cake = null;
  state.addons = new Set();
  state.entry = null;
  state.stepIndex = 0;
  save();
  render();
}

function next(){
  if (state.stepIndex < CONFIG.steps.length - 1){
    state.stepIndex++;
    save();
    render();
    window.scrollTo({top:0, behavior:"smooth"});
  }
}
function back(){
  if (state.stepIndex > 0){
    state.stepIndex--;
    save();
    render();
    window.scrollTo({top:0, behavior:"smooth"});
  }
}

function calcTotal(){
  let total = CONFIG.basePrice;

  // flow-based price (kept 0 currently)
  if (state.flow === "gaming" && state.gamingDuration){
    const d = CONFIG.gamingDurations.find(x=>x.id===state.gamingDuration);
    total += d ? d.price : 0;
  }

  if (state.cake){
    const c = CONFIG.cakes.find(x=>x.id===state.cake);
    total += c ? c.price : 0;
  }

  for (const a of state.addons){
    const item = CONFIG.addons.find(x=>x.id===a);
    total += item ? item.price : 0;
  }

  if (state.entry){
    const e = CONFIG.entryOptions.find(x=>x.id===state.entry);
    total += e ? e.price : 0;
  }

  return total;
}

function renderStepper(root){
  const steps = CONFIG.steps;
  const wrap = el("div", {class:"stepper"});
  steps.forEach((s, idx)=>{
    const cls = idx === state.stepIndex ? "step active" : (idx < state.stepIndex ? "step done" : "step");
    wrap.appendChild(el("div", {class: cls}, el("span", {}, `${idx+1}.`), el("span", {}, s.label)));
  });
  root.appendChild(wrap);
}

function renderFlowPicker(root){
  const flows = [
    {id:"celebration", title:"Celebration", desc:"Occasion + cake + decor + entry"},
    {id:"gaming", title:"Gaming Zone", desc:"Choose duration + food + celebrate"},
    {id:"cinema", title:"Cinema", desc:"Screening experience flow"},
    {id:"entertainment", title:"Entertainment", desc:"Stand-up / concert + celebration type"},
  ];
  const row = el("div", {style:"display:flex; gap:10px; flex-wrap:wrap; margin:8px 0 10px"});
  flows.forEach(f=>{
    const is = state.flow === f.id;
    row.appendChild(el("button", {
      class: "btn secondary",
      style: `box-shadow:none; border-color:${is ? "rgba(76,243,255,.35)" : "rgba(255,255,255,.12)"}; background:${is ? "rgba(76,243,255,.10)" : "rgba(255,255,255,.06)"}`,
      onclick: ()=>setFlow(f.id)
    }, f.title));
  });
  root.appendChild(row);
}

function renderDetails(root){
  const d = state.details;
  const fields = el("div", {class:"form-row"},
    field("Name", "text", d.name, (v)=>{d.name=v; save();}),
    field("Phone", "tel", d.phone, (v)=>{d.phone=v; save();}),
    field("City", "text", d.city, (v)=>{d.city=v; save();}),
    field("Date", "date", d.date, (v)=>{d.date=v; save();}),
  );
  const notes = el("div", {class:"field"},
    el("label", {}, "Notes (optional)"),
    el("textarea", {placeholder:"Any special request...", oninput:(e)=>{d.notes=e.target.value; save();}}, d.notes || "")
  );

  root.appendChild(fields);
  root.appendChild(notes);
  root.appendChild(el("div", {class:"note"}, "Next: Choose occasion (celebration) or duration (gaming)."));
}

function field(label, type, value, onChange){
  const id = "f_"+Math.random().toString(16).slice(2);
  return el("div", {class:"field"},
    el("label", {for:id}, label),
    el("input", {id, type, value: value || "", placeholder: label, oninput:(e)=>onChange(e.target.value)})
  );
}

function renderOccasion(root){
  if (state.flow === "gaming"){
    root.appendChild(el("div", {class:"sub", style:"margin-bottom:8px"}, "Select duration for Gaming Zone"));
    const grid = el("div", {class:"grid-cards"});
    CONFIG.gamingDurations.forEach(opt=>{
      const selected = state.gamingDuration === opt.id;
      grid.appendChild(optionCard({
        selected,
        title: opt.title,
        desc: `${opt.desc} • ${money(opt.price)}`,
        img: "assets/gaming_room2.webp",
        onClick: ()=>{ state.gamingDuration = opt.id; save(); render(); }
      }));
    });
    root.appendChild(grid);
    root.appendChild(el("div", {class:"note"}, "You can add food + celebration add-ons in the next steps."));
    return;
  }

  if (state.flow === "entertainment"){
    // Entertainment: choose type like stand-up / concert
    const options = [
      {id:"standup", title:"Stand-up Comedy", desc:"Comedy night", img:"assets/ent_stage.webp"},
      {id:"concert", title:"Mini Concert", desc:"Live performance", img:"assets/ent_entry.webp"},
    ];
    root.appendChild(el("div", {class:"sub", style:"margin-bottom:8px"}, "Select entertainment type (2 options)"));
    const grid = el("div", {class:"grid-cards"});
    options.forEach(opt=>{
      const selected = state.occasion === opt.id;
      grid.appendChild(optionCard({
        selected,
        title: opt.title,
        desc: opt.desc,
        img: opt.img,
        onClick: ()=>{ state.occasion = opt.id; save(); render(); }
      }));
    });
    root.appendChild(grid);
    root.appendChild(el("div", {class:"note"}, "Celebration can be added in add-ons (decor/cake/food)."));
    return;
  }

  // Default: Celebration/Cinema uses 2 options (as requested)
  root.appendChild(el("div", {class:"sub", style:"margin-bottom:8px"}, "Select the occasion (2 choices)"));
  const grid = el("div", {class:"grid-cards"});
  CONFIG.celebrationOccasions.forEach(opt=>{
    const selected = state.occasion === opt.id;
    grid.appendChild(optionCard({
      selected,
      title: opt.title,
      desc: opt.desc,
      img: opt.img,
      onClick: ()=>{ state.occasion = opt.id; save(); render(); }
    }));
  });
  root.appendChild(grid);

  // extra nickname input like reference
  root.appendChild(el("div", {style:"margin-top:12px"},
    el("div", {class:"field"},
      el("label", {}, "Nick name (optional)"),
      el("input", {type:"text", placeholder:"Type here", value: state.details.nickname || "", oninput:(e)=>{ state.details.nickname = e.target.value; save(); }})
    )
  ));
}

function optionCard({selected, title, desc, img, onClick}){
  return el("div", {class:"opt"+(selected?" selected":""), onclick:onClick},
    el("div", {class:"thumb"}, el("img", {src: img, alt: title})),
    el("div", {class:"meta"},
      el("div", {class:"t"}, title),
      el("div", {class:"d"}, desc)
    )
  );
}

function renderCake(root){
  root.appendChild(el("div", {class:"sub", style:"margin-bottom:8px"}, "Choose cake option"));
  const grid = el("div", {class:"grid-cards"});
  CONFIG.cakes.forEach(opt=>{
    const selected = state.cake === opt.id;
    grid.appendChild(optionCard({
      selected,
      title: opt.title,
      desc: `${opt.desc} • ${money(opt.price)}`,
      img: opt.img,
      onClick: ()=>{ state.cake = opt.id; save(); render(); }
    }));
  });
  root.appendChild(grid);
}

function renderAddons(root){
  root.appendChild(el("div", {class:"sub", style:"margin-bottom:8px"}, "Add-ons (decor / gift / food)"));
  const grid = el("div", {class:"grid-cards"});
  CONFIG.addons.forEach(opt=>{
    const selected = state.addons.has(opt.id);
    grid.appendChild(el("div", {
      class:"opt"+(selected?" selected":""),
      onclick: ()=>{ 
        if (state.addons.has(opt.id)) state.addons.delete(opt.id);
        else state.addons.add(opt.id);
        save(); render();
      }
    },
      el("div", {class:"thumb"}, el("img", {src: opt.img, alt: opt.title})),
      el("div", {class:"meta"},
        el("div", {class:"t"}, opt.title),
        el("div", {class:"d"}, `${opt.desc} • ${money(opt.price)}`)
      )
    ));
  });

  root.appendChild(grid);

  // extra: for gaming, allow "celebrate while gaming" toggle
  if (state.flow === "gaming"){
    const key = "celebrateWhileGaming";
    const val = !!state.details[key];
    root.appendChild(el("div", {style:"margin-top:12px"},
      el("div", {class:"field"},
        el("label", {}, "Celebrate while gaming?"),
        el("select", {onchange:(e)=>{ state.details[key] = (e.target.value === "yes"); save(); }},
          el("option", {value:"no", selected: !val}, "No"),
          el("option", {value:"yes", selected: val}, "Yes"),
        )
      )
    ));
  }

  // food note
  root.appendChild(el("div", {class:"note"}, "Food choices can be refined later (you can connect to menu / WhatsApp)."));
}

function renderEntry(root){
  root.appendChild(el("div", {class:"sub", style:"margin-bottom:8px"}, "Select Entry style (3 options)"));
  const grid = el("div", {class:"grid-cards"});
  CONFIG.entryOptions.forEach(opt=>{
    const selected = state.entry === opt.id;
    grid.appendChild(optionCard({
      selected,
      title: opt.title,
      desc: `${opt.desc} • ${money(opt.price)}`,
      img: opt.img,
      onClick: ()=>{ state.entry = opt.id; save(); render(); }
    }));
  });
  root.appendChild(grid);
}

function renderPayment(root){
  root.appendChild(el("div", {class:"sub"}, "Payment / Confirmation"));
  root.appendChild(el("p", {class:"small"}, CONFIG.paymentNote));
  const total = calcTotal();
  root.appendChild(el("div", {class:"panel", style:"margin-top:12px; box-shadow:none; background:rgba(0,0,0,.18)"},
    el("div", {class:"content"},
      el("div", {class:"total"},
        el("strong", {}, "Total"),
        el("div", {class:"amt"}, money(total))
      ),
      el("div", {class:"note"}, "Next step: Connect payment or send booking summary to WhatsApp.")
    )
  ));

  const btnRow = el("div", {style:"display:flex; gap:10px; flex-wrap:wrap; margin-top:12px"},
    el("button", {class:"btn", onclick: ()=>downloadSummary()}, "Download Summary (JSON)"),
    el("button", {class:"btn secondary", onclick: ()=>resetAll(), style:"box-shadow:none"}, "Reset")
  );
  root.appendChild(btnRow);
}

function downloadSummary(){
  const payload = {
    flow: state.flow,
    details: state.details,
    occasion: state.occasion,
    gamingDuration: state.gamingDuration,
    cake: state.cake,
    addons: Array.from(state.addons),
    entry: state.entry,
    total: calcTotal(),
    currency: CONFIG.currency
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "playhauz-booking-summary.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

function resetAll(){
  localStorage.removeItem(STORAGE_KEY);
  window.location.reload();
}

function renderSummary(root){
  const total = calcTotal();
  const items = [];

  items.push(["Flow", state.flow]);
  if (state.flow === "gaming") items.push(["Duration", state.gamingDuration || "-"]);
  items.push(["Occasion", state.occasion || "-"]);
  items.push(["Cake", state.cake || "-"]);
  items.push(["Add-ons", Array.from(state.addons).join(", ") || "-"]);
  items.push(["Entry", state.entry || "-"]);

  root.appendChild(el("div", {class:"summary"},
    el("div", {class:"total"},
      el("strong", {}, "Total"),
      el("div", {class:"amt"}, money(total))
    ),
    el("div", {class:"small"}, "Booking summary"),
    el("div", {style:"margin-top:10px"},
      ...items.map(([k,v])=>el("div", {class:"sum-row"},
        el("span", {}, k),
        el("span", {}, v)
      ))
    ),
    el("div", {class:"note"}, "All prices are 000 for now. Update later.")
  ));
}

function validateStep(){
  const step = CONFIG.steps[state.stepIndex].id;
  if (step === "occasion"){
    if (state.flow === "gaming") return !!state.gamingDuration;
    return !!state.occasion;
  }
  if (step === "entry") return !!state.entry;
  return true;
}

function render(){
  const mount = document.getElementById("app");
  mount.innerHTML = "";

  const header = el("div", {class:"ph"},
    el("h1", {}, "Booking"),
    el("p", {class:"sub"}, "Multi-step booking flow • Glitch theme on all pages")
  );
  const panel = el("div", {class:"panel"});
  panel.appendChild(header);

  const content = el("div", {class:"content"});
  renderFlowPicker(content);
  renderStepper(content);

  const step = CONFIG.steps[state.stepIndex].id;
  const titleMap = {
    details: "Basic Details",
    occasion: state.flow === "gaming" ? "Duration" : "Occasion",
    cake: "Cake",
    addons: "Add-ons",
    entry: "Entry",
    payment: "Payment",
  };
  content.appendChild(el("div", {class:"badge", style:"margin:0 0 12px"}, `Step: ${titleMap[step] || step}`));

  // step body
  if (step === "details") renderDetails(content);
  if (step === "occasion") renderOccasion(content);
  if (step === "cake") renderCake(content);
  if (step === "addons") renderAddons(content);
  if (step === "entry") renderEntry(content);
  if (step === "payment") renderPayment(content);

  // actions
  const canNext = validateStep();
  content.appendChild(el("div", {class:"actions"},
    el("button", {class:"btn secondary", onclick: back, disabled: state.stepIndex===0}, "Back"),
    el("button", {class:"btn", onclick: next, disabled: !canNext || state.stepIndex===CONFIG.steps.length-1}, "Next step")
  ));

  panel.appendChild(content);

  // layout grid with summary
  const left = el("div", {}, panel);
  const right = el("div", {class:"panel"}, el("div", {class:"ph"}, el("h1", {}, "Summary"), el("p", {class:"sub"}, "Live total & selections")));
  renderSummary(right);

  const grid = el("div", {class:"wiz-grid"}, left, right);
  mount.appendChild(grid);

  // if payment step, change next button state
  const actionButtons = content.querySelectorAll("button.btn");
  if (step === "payment"){
    // disable next (already)
  }
}

window.addEventListener("DOMContentLoaded", ()=>{
  load();
  render();
});
