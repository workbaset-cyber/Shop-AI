const STORAGE_KEY = "dukaanai-demo-v1";

const starterData = {
  products: [
    {id:1,name:"Amul Milk 500ml",category:"Dairy",buy:24,sell:30,qty:18,limit:8},
    {id:2,name:"Maggi Noodles",category:"Snacks",buy:12,sell:15,qty:5,limit:10},
    {id:3,name:"Fortune Oil 1L",category:"Grocery",buy:130,sell:145,qty:14,limit:5},
    {id:4,name:"Tata Salt 1kg",category:"Grocery",buy:20,sell:25,qty:2,limit:6},
    {id:5,name:"Parle-G Biscuit",category:"Snacks",buy:5,sell:6,qty:30,limit:10},
    {id:6,name:"Rice 1kg",category:"Grocery",buy:48,sell:55,qty:22,limit:5}
  ],
  sales: [],
  customers: [
    {id:1,name:"Rahul Sharma",phone:"9876543210",purchases:0,balance:0},
    {id:2,name:"Priya Verma",phone:"9123456780",purchases:0,balance:0}
  ],
  cart: []
};

let data = loadData();
let toastTimer;

function loadData(){
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(starterData);
  }
  catch(e){
    return JSON.parse(JSON.stringify(starterData));
  }
}

function saveData(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  renderAll();
}

function money(n){
  return "₹" + Number(n || 0).toLocaleString("en-IN",{maximumFractionDigits:2});
}

function escapeHTML(value){
  return String(value).replace(/[&<>"']/g, c=>({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[c]));
}
function formatChatText(value) {
  return escapeHTML(value)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}
function toast(message){
  const el=document.getElementById("toast");
  el.textContent=message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove("show"),2300);
}

function todaySales(){
  const today=new Date().toDateString();
  return data.sales.filter(s=>new Date(s.date).toDateString()===today);
}

function totalOf(sales){
  return sales.reduce((sum,s)=>sum+s.total,0);
}

function profitOf(sales){
  return sales.reduce((sum,s)=>sum+s.profit,0);
}

function lowProducts(){
  return data.products.filter(p=>p.qty<=p.limit);
}

function showPage(name){
  document.querySelectorAll(".page").forEach(p=>
    p.classList.toggle("active",p.id==="page-"+name)
  );

  document.querySelectorAll(".nav-link[data-page]").forEach(b=>
    b.classList.toggle("active",b.dataset.page===name)
  );

  const active=document.querySelector('.nav-link[data-page="'+name+'"]');

  document.getElementById("pageCrumb").textContent=
    active?active.textContent.trim():"Dashboard";

  document.getElementById("sidebar").classList.remove("open");

  if(name==="billing") renderBilling();
}

document.querySelectorAll(".nav-link[data-page]").forEach(btn=>
  btn.addEventListener("click",()=>showPage(btn.dataset.page))
);

document.querySelectorAll("[data-go]").forEach(btn=>
  btn.addEventListener("click",()=>showPage(btn.dataset.go))
);

document.getElementById("menuToggle").addEventListener("click",()=>
  document.getElementById("sidebar").classList.toggle("open")
);

document.getElementById("quickAdd").addEventListener("click",()=>{
  showPage("products");
  document.getElementById("productFormPanel").classList.remove("hidden");
});

function renderDashboard(){
  const sales=todaySales();

  document.getElementById("statSales").textContent=money(totalOf(sales));
  document.getElementById("statProfit").textContent=money(profitOf(sales));
  document.getElementById("statProducts").textContent=data.products.length;
  document.getElementById("statLow").textContent=lowProducts().length;
  document.getElementById("alertCount").textContent=lowProducts().length;

  const low=lowProducts();

  document.getElementById("lowStockList").innerHTML=low.length
    ?low.slice(0,4).map(p=>`
      <div class="attention-item">
        <div>
          <strong>${escapeHTML(p.name)}</strong>
          <small>${escapeHTML(p.category||"Uncategorized")}</small>
        </div>
        <span class="stock-tag">
          ${p.qty===0?"Out of stock":p.qty+" left"}
        </span>
      </div>
    `).join("")
    :'<p class="muted">All products are above their stock limits. Great work!</p>';

  document.getElementById("recentSales").innerHTML=data.sales.length
    ?data.sales.slice(-5).reverse().map(s=>`
      <tr>
        <td>${new Date(s.date).toLocaleString()}</td>
        <td>${s.items.length} items</td>
        <td>${escapeHTML(s.payment)}</td>
        <td><strong>${money(s.total)}</strong></td>
      </tr>
    `).join("")
    :'<tr><td colspan="4" class="empty-cell">No sales recorded yet. Create your first sale.</td></tr>';
}


function renderProducts(){
  const q=(document.getElementById("productSearch").value||"").toLowerCase();

  const list=data.products.filter(p=>
    (p.name+" "+p.category).toLowerCase().includes(q)
  );

  document.getElementById("productCount").textContent=
    data.products.length+" products";

  document.getElementById("productRows").innerHTML=list.length
    ?list.map(p=>`
      <tr>
        <td class="product-cell">${escapeHTML(p.name)}</td>
        <td>${escapeHTML(p.category||"—")}</td>
        <td>${money(p.buy)}</td>
        <td>${money(p.sell)}</td>
        <td>${p.qty}</td>
        <td>
          <span class="stock-tag">
            ${p.qty===0?"Out of stock":p.qty<=p.limit?"Low stock":"In stock"}
          </span>
        </td>
        <td>
          <button class="delete-product-btn"
            data-product-id="${p.id}">
            Delete
          </button>
        </td>
      </tr>
    `).join("")
    :'<tr><td colspan="7" class="empty-cell">No matching products found.</td></tr>';

  document.querySelectorAll(".delete-product-btn").forEach(button=>{
    button.addEventListener("click",()=>{
      const id=button.dataset.productId;
      const product=data.products.find(p=>String(p.id)===id);

      if(!product) return;

      if(!confirm(`Delete ${product.name} from inventory?`)) return;

      data.products=data.products.filter(p=>String(p.id)!==id);

      saveData();
      renderProducts();
      renderDashboard();
      renderBilling();
      renderAnalytics();

      toast("Product deleted successfully!");
    });
  });
}
// SHOW AND HIDE PRODUCT FORM

const showProductButton = document.getElementById("showProductForm");
const productFormPanel = document.getElementById("productFormPanel");
const closeProductButton = document.getElementById("closeProductForm");

if (showProductButton && productFormPanel) {
  showProductButton.addEventListener("click", () => {
    productFormPanel.classList.remove("hidden");
  });
}

if (closeProductButton && productFormPanel) {
  closeProductButton.addEventListener("click", () => {
    productFormPanel.classList.add("hidden");
  });
}
// BILINGUAL VOICE PRODUCT ENTRY

const voiceButton = document.getElementById("voiceProductBtn");
const voiceLanguage = document.getElementById("voiceLanguage");
const voiceStatus = document.getElementById("voiceStatus");

if (voiceButton && voiceLanguage && voiceStatus) {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    voiceButton.disabled = true;
    voiceStatus.textContent =
      "Voice recognition is not supported in this browser.";
  } else {
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    voiceButton.addEventListener("click", () => {
      recognition.lang = voiceLanguage.value;

      voiceStatus.textContent =
        voiceLanguage.value === "hi-IN"
          ? "सुन रहा है... बोलिए।"
          : "Listening... Speak now.";

      try {
        recognition.start();
      } catch (error) {
        voiceStatus.textContent =
          "Please wait a moment and try again.";
      }
    });

    recognition.onresult = async (event) => {
      const spokenText =
        event.results[0][0].transcript.trim();

      voiceStatus.textContent =
        "Recognized: " + spokenText + " — Gemini is processing...";

      await interpretVoiceProduct(spokenText);
    };

    recognition.onerror = (event) => {
      const messages = {
        "not-allowed":
          "Allow microphone permission and try again.",
        "no-speech":
          "No speech detected. Please try again.",
        "network":
          "Check your internet connection."
      };

      voiceStatus.textContent =
        messages[event.error] || ("Voice error: " + event.error);
    };
  }
}

async function interpretVoiceProduct(spokenText) {
  try {
    const response = await fetch("/api/voice-product", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        speech: spokenText,
        language: voiceLanguage.value
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Gemini could not understand the command."
      );
    }

    if (
      !result.productName ||
      !Number.isFinite(result.quantity) ||
      result.quantity <= 0
    ) {
      throw new Error(
        "Product name or quantity was missing. Please try again."
      );
    }

    document.getElementById("productName").value =
      result.productName;

    document.getElementById("productQty").value =
      result.quantity;

    if (result.category) {
      document.getElementById("productCategory").value =
        result.category;
    }

    if (result.purchasePrice !== null &&
        result.purchasePrice !== undefined) {
      document.getElementById("purchasePrice").value =
        result.purchasePrice;
    }

    if (result.sellingPrice !== null &&
        result.sellingPrice !== undefined) {
      document.getElementById("sellingPrice").value =
        result.sellingPrice;
    }

    document.getElementById("productFormPanel")
      .classList.remove("hidden");

    voiceStatus.textContent =
      "Gemini filled the form. Check the details and tap Save product.";

    toast("Voice details added. Please review before saving.");

  } catch (error) {
    voiceStatus.textContent = error.message;
  }
}


document.getElementById("productForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = document.getElementById("productName").value.trim();
  const buy = Number(document.getElementById("purchasePrice").value);
  const sell = Number(document.getElementById("sellingPrice").value);
  const qty = Number(document.getElementById("productQty").value);
  const limit = Number(document.getElementById("productLimit").value || 5);
  const category =
    document.getElementById("productCategory").value.trim() || "General";

  if (!name || buy < 0 || sell < 0 || qty <= 0 ||
      !Number.isFinite(buy) || !Number.isFinite(sell) ||
      !Number.isFinite(qty) || !Number.isFinite(limit)) {
    toast("Please enter valid product details.");
    return;
  }

  const existing = data.products.find(
    p => p.name.trim().toLowerCase() === name.toLowerCase()
  );

  if (existing) {
    const confirmed = confirm(
      `${name} already exists.\n\n` +
      `Old purchase price: ${money(existing.buy)}\n` +
      `New purchase price: ${money(buy)}\n\n` +
      `Old selling price: ${money(existing.sell)}\n` +
      `New selling price: ${money(sell)}\n\n` +
      `Add ${qty} units to existing stock and update prices?`
    );

    if (!confirmed) return;

    existing.qty += qty;
    existing.buy = buy;
    existing.sell = sell;
    existing.limit = limit;
    existing.category = category;

    toast("Existing product stock and prices updated.");
  } else {
    data.products.push({
      id: Date.now(),
      name,
      category,
      buy,
      sell,
      qty,
      limit
    });

    toast("New product added successfully.");
  }

  e.target.reset();
  document.getElementById("productLimit").value = 5;
  document.getElementById("productFormPanel").classList.add("hidden");

  saveData();
});


function renderInventory(){
  const low=lowProducts().length;
  const out=data.products.filter(p=>p.qty===0).length;

  document.getElementById("invTotal").textContent=data.products.length;
  document.getElementById("invHealthy").textContent=data.products.length-low;
  document.getElementById("invLow").textContent=low;
  document.getElementById("invOut").textContent=out;

  document.getElementById("inventoryList").innerHTML=data.products.map(p=>{
    const max=Math.max(p.limit*3,p.qty,1);
    const percent=Math.min(100,p.qty/max*100);
    const cls=p.qty===0?"out":p.qty<=p.limit?"low":"";

    return `
      <div class="inventory-row">
        <div class="inventory-name">
          ${escapeHTML(p.name)}
          <small>${escapeHTML(p.category)}</small>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${cls}" style="width:${percent}%"></div>
        </div>
        <div class="inventory-qty">${p.qty} units</div>
      </div>
    `;
  }).join("")||'<p class="empty-cell">Add products to see inventory.</p>';
}

function renderBilling(){
  const q=(document.getElementById("billSearch").value||"").toLowerCase();

  const products=data.products.filter(p=>
    p.name.toLowerCase().includes(q)&&p.qty>0
  );

  document.getElementById("billProducts").innerHTML=products.map(p=>`
    <button class="bill-product" data-add-cart="${p.id}">
      <strong>${escapeHTML(p.name)}</strong>
      <small>${p.qty} available</small>
      <span>${money(p.sell)} · Add +</span>
    </button>
  `).join("")||'<p class="empty-cell">No available products match your search.</p>';

  document.querySelectorAll("[data-add-cart]").forEach(btn=>
    btn.addEventListener("click",()=>addToCart(Number(btn.dataset.addCart)))
  );

  renderCart();
}

document.getElementById("billSearch").addEventListener("input",renderBilling);

function addToCart(id){
  const p=data.products.find(x=>x.id===id);
  if(!p)return;

  const line=data.cart.find(x=>x.id===id);

  if(line){
    if(line.qty>=p.qty){
      toast("Not enough stock available.");
      return;
    }
    line.qty++;
  }else{
    data.cart.push({id,qty:1});
  }

  renderCart();
}

function renderSalesHistory() {
  const history = document.getElementById("salesHistory");

  if (!history) return;

  history.innerHTML = data.sales.length
    ? [...data.sales].reverse().map(s => `
        <tr>
          <td>${new Date(s.date).toLocaleString("en-IN")}</td>
          <td>${escapeHTML(s.customer || "Walk-in")}</td>
          <td>${(s.items || []).reduce((sum, item) => sum + Number(item.qty || 0), 0)}</td>
          <td>${escapeHTML(s.payment || "Cash")}</td>
          <td>${money(s.total)}</td>
        </tr>
      `).join("")
    : '<tr><td colspan="5" class="empty-cell">No sales recorded yet.</td></tr>';
}

function changeCart(id,delta){
  const line=data.cart.find(x=>x.id===id);
  const p=data.products.find(x=>x.id===id);

  if(!line||!p)return;

  line.qty+=delta;

  if(line.qty<=0){
    data.cart=data.cart.filter(x=>x.id!==id);
  }else if(line.qty>p.qty){
    line.qty=p.qty;
    toast("Maximum available stock reached.");
  }

  renderCart();
}

function cartTotal(){
  return data.cart.reduce((sum,line)=>{
    const p=data.products.find(x=>x.id===line.id);
    return sum+(p?p.sell*line.qty:0);
  },0);
}

function renderCart(){
  document.getElementById("cartCount").textContent=
    data.cart.reduce((s,x)=>s+x.qty,0)+" items";

  document.getElementById("cartTotal").textContent=money(cartTotal());

  document.getElementById("cartItems").innerHTML=data.cart.length
    ?data.cart.map(line=>{
      const p=data.products.find(x=>x.id===line.id);

      return p?`
        <div class="cart-line">
          <div>
            <strong>${escapeHTML(p.name)}</strong>
            <small>${money(p.sell)} each</small>
          </div>
          <div class="qty-controls">
            <button data-change="${p.id}" data-delta="-1">−</button>
            <strong>${line.qty}</strong>
            <button data-change="${p.id}" data-delta="1">+</button>
          </div>
        </div>
      `:"";
    }).join("")
    :'<p class="empty-cell">Your cart is empty.</p>';

  document.querySelectorAll("[data-change]").forEach(b=>
    b.addEventListener("click",()=>
      changeCart(Number(b.dataset.change),Number(b.dataset.delta))
    )
  );
}

document.getElementById("completeSale").addEventListener("click",()=>{
  if(!data.cart.length){
    toast("Add at least one product first.");
    return;
  }

  const items=data.cart.map(line=>{
    const p=data.products.find(x=>x.id===line.id);

    return {
      id:p.id,
      name:p.name,
      qty:line.qty,
      price:p.sell,
      buy:p.buy
    };
  });

  for(const item of items){
    const p=data.products.find(x=>x.id===item.id);

    if(!p||p.qty<item.qty){
      toast("Stock changed. Please review your cart.");
      return;
    }
  }

  const total=items.reduce((s,x)=>s+x.price*x.qty,0);
  const profit=items.reduce((s,x)=>s+(x.price-x.buy)*x.qty,0);

  const payment=document.getElementById("paymentMethod").value;
  const customerName=document.getElementById("billCustomer").value.trim();

  if(payment==="Credit (Udhaar)"&&!customerName){
    toast("Enter customer name for a credit sale.");
    return;
  }

  items.forEach(item=>
    data.products.find(p=>p.id===item.id).qty-=item.qty
  );

  if(payment==="Credit (Udhaar)"){
    let customer=data.customers.find(c=>
      c.name.toLowerCase()===customerName.toLowerCase()
    );

    if(!customer){
      customer={
        id:Date.now(),
        name:customerName,
        phone:"",
        purchases:0,
        balance:0
      };
      data.customers.push(customer);
    }

    customer.balance+=total;
    customer.purchases+=total;

  }else if(customerName){
    let customer=data.customers.find(c=>
      c.name.toLowerCase()===customerName.toLowerCase()
    );

    if(!customer){
      customer={
        id:Date.now(),
        name:customerName,
        phone:"",
        purchases:0,
        balance:0
      };
      data.customers.push(customer);
    }

    customer.purchases+=total;
  }

  data.sales.push({
    id:Date.now(),
    date:new Date().toISOString(),
    items,
    total,
    profit,
    payment,
    customer:customerName||"Walk-in"
  });

  data.cart=[];
  document.getElementById("billCustomer").value="";

  saveData();
  renderBilling();
  toast("Sale completed. Inventory updated!");
});

function renderCustomers(){
  document.getElementById("customerRows").innerHTML=data.customers.length
    ?data.customers.map(c=>`
      <tr>
        <td class="product-cell">${escapeHTML(c.name)}</td>
        <td>${escapeHTML(c.phone||"—")}</td>
        <td>${money(c.purchases)}</td>
        <td class="customer-balance">${money(c.balance)}</td>
      </tr>
    `).join("")
    :'<tr><td colspan="4" class="empty-cell">No customers added yet.</td></tr>';
}

document.getElementById("addCustomerBtn").addEventListener("click",()=>
  document.getElementById("customerFormPanel").classList.toggle("hidden")
);

document.getElementById("customerForm").addEventListener("submit",e=>{
  e.preventDefault();

  data.customers.push({
    id:Date.now(),
    name:document.getElementById("customerName").value.trim(),
    phone:document.getElementById("customerPhone").value.trim(),
    purchases:0,
    balance:0
  });

  e.target.reset();
  document.getElementById("customerFormPanel").classList.add("hidden");

  saveData();
  toast("Customer added.");
});

function renderUdhaar(){
  const debtors=data.customers.filter(c=>c.balance>0);

  document.getElementById("udhaarTotal").textContent=
    money(debtors.reduce((s,c)=>s+c.balance,0));

  document.getElementById("udhaarPeople").textContent=debtors.length;

  document.getElementById("udhaarRows").innerHTML=debtors.length
    ?debtors.map(c=>`
      <tr>
        <td class="product-cell">${escapeHTML(c.name)}</td>
        <td>${escapeHTML(c.phone||"—")}</td>
        <td class="customer-balance">${money(c.balance)}</td>
        <td><button class="text-btn" data-paid="${c.id}">Mark paid</button></td>
      </tr>
    `).join("")
    :'<tr><td colspan="4" class="empty-cell">No outstanding customer credit.</td></tr>';

  document.querySelectorAll("[data-paid]").forEach(b=>
    b.addEventListener("click",()=>{
      const c=data.customers.find(x=>x.id===Number(b.dataset.paid));

      if(c){
        c.balance=0;
        saveData();
        toast("Balance marked as paid.");
      }
    })
  );
}

function renderAnalytics(){
  const all=data.sales;

  document.getElementById("anaSales").textContent=money(totalOf(all));
  document.getElementById("anaProfit").textContent=money(profitOf(all));
  document.getElementById("anaTransactions").textContent=all.length;

  document.getElementById("anaUnits").textContent=
    data.products.reduce((s,p)=>s+p.qty,0);

  const counts={};

  all.forEach(s=>
    s.items.forEach(i=>
      counts[i.name]=(counts[i.name]||0)+i.qty
    )
  );

  const best=Object.entries(counts)
    .sort((a,b)=>b[1]-a[1])
    .slice(0,5);

  document.getElementById("bestSellers").innerHTML=best.length
    ?best.map(([name,qty])=>`
      <div class="inventory-row">
        <div class="inventory-name">${escapeHTML(name)}</div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${Math.min(100,qty/Math.max(...best.map(x=>x[1]))*100)}%"></div>
        </div>
        <div class="inventory-qty">${qty} sold</div>
      </div>
    `).join("")
    :'<p class="muted">Complete sales to see your best-selling products.</p>';

  document.getElementById("insightTitle").textContent=all.length
    ?"Your store has recorded "+all.length+" sale"+(all.length===1?"":"s")
    :"Start recording sales to unlock insights";

  document.getElementById("insightText").textContent=all.length
    ?`Recorded revenue is ${money(totalOf(all))} with estimated gross profit of ${money(profitOf(all))}. ${lowProducts().length} products currently need stock attention.`
    :"Once you record transactions, DukaanAI can summarize sales, estimated gross profit and stock levels.";
}

function assistantReply(question){
  const q=question.toLowerCase();
  const sales=todaySales();
  const low=lowProducts();
  const revenue=totalOf(sales);
  const profit=profitOf(sales);

  if(q.includes("low")||q.includes("stock")||q.includes("khatam"))
    return low.length
      ?`These products need attention: ${low.map(p=>`${p.name} (${p.qty} left)`).join(", ")}. Review your supplier stock before they run out.`
      :"All your products are currently above their low-stock limits.";

  if(q.includes("sale")||q.includes("bik")||q.includes("revenue"))
    return `Your recorded sales today are ${money(revenue)} across ${sales.length} transaction(s). This answer is calculated from sales saved in this demo.`;

  if(q.includes("profit")||q.includes("munafa"))
    return `Your estimated gross profit today is ${money(profit)}. This is selling price minus purchase cost and does not include rent, salaries or other expenses.`;

  if(q.includes("restock")||q.includes("order"))
    return low.length
      ?`Consider reviewing these items for restocking: ${low.map(p=>p.name).join(", ")}. Check your recent demand and supplier lead time before deciding quantities.`
      :"No urgent low-stock items right now. Keep monitoring sales trends.";

  if(q.includes("hello")||q.includes("namaste")||q.includes("hi "))
    return "Namaste! I can summarize your recorded sales, stock status and estimated gross profit. Try asking about low stock or today's sales.";

  return `I can help with store data. Your catalogue has ${data.products.length} products, ${low.length} low-stock items and ${data.sales.length} recorded sales in total. Try asking: "How much stock is low?" or "Show today's sales."`;
}

function addChat(text,type){
  const box=document.getElementById("chatMessages");
  const bubble=document.createElement("div");

  bubble.className="chat-bubble "+type;
  bubble.textContent=text;

  box.appendChild(bubble);
  box.scrollTop=box.scrollHeight;
}

async function sendChat(text) {
  const question = String(text || "").trim();

  if (!question) return;

  addChat(question, "user");
  addChat("DukaanAI is thinking...", "bot");

  const chatBox = document.getElementById("chatMessages");
  const waitingBubble = chatBox.lastElementChild;

  // Send only the store information needed for the answer.
  const store = {
    products: data.products.map(p => ({
      name: p.name,
      category: p.category,
      quantity: p.qty,
      purchasePrice: p.buy,
      sellingPrice: p.sell,
      lowStockLimit: p.limit
    })),

    sales: data.sales.slice(-30).map(s => ({
      date: s.date,
      total: s.total,
      estimatedGrossProfit: s.profit,
      payment: s.payment,
      items: s.items
    })),

    totalProducts: data.products.length,

    lowStockProducts: lowProducts().map(p => ({
      name: p.name,
      quantity: p.qty,
      lowStockLimit: p.limit
    }))
  };

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        question,
        store
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Gemini request failed.");
    }

    waitingBubble.innerHTML =
  formatChatText(result.reply || "I could not generate a reply.");

  } catch (error) {
    waitingBubble.textContent =
      "Gemini is unavailable: " + error.message;
  }

  chatBox.scrollTop = chatBox.scrollHeight;
}

document.getElementById("chatForm").addEventListener("submit", e => {
  e.preventDefault();

  const input = document.getElementById("chatInput");
  const message = input.value;

  input.value = "";
  sendChat(message);
});

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => {
    sendChat(button.dataset.prompt);
  });
});

document.getElementById("resetData").addEventListener("click",()=>{
  if(confirm("Reset all DukaanAI demo data on this device?")){
    data=JSON.parse(JSON.stringify(starterData));
    localStorage.removeItem(STORAGE_KEY);
    saveData();
    renderBilling();
    renderSalesHistory();
    toast("Demo data reset.");
  }
});

function renderAll(){
  renderDashboard();
  renderProducts();
  renderInventory();
  renderCustomers();
  renderUdhaar();
  renderAnalytics();
  renderBilling();
}

renderAll();