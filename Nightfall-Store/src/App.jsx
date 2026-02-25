import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, addDoc, serverTimestamp, updateDoc, arrayUnion } from 'firebase/firestore';
import { 
  Search, Plus, Minus, CheckCircle2, X, ArrowRight, Star,
  ArrowLeft, Trophy, Pencil, Check, Users, AlertCircle,
  Eye, EyeOff, CreditCard, Lock, Loader2, LogOut, MessageSquare, Terminal,
  DollarSign, Send, ExternalLink, Wallet, FileText, ShieldCheck, Clock,
  MessageCircle, BellRing, Sparkles, PackageCheck, BadgeCheck, XCircle
} from 'lucide-react';

// --- FIREBASE INITIALIZATION ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'nightfall-final-v29';

// --- CONFIGURATION ---
const SITE_NAME = "Nightfall"; 
const LOGO_IMAGE = "https://cdn.discordapp.com/attachments/1469480401805381665/1475902528456622080/IMG_1031.png?ex=699f2cd7&is=699ddb57&hm=118e77ee3da61e5ef90917166ba62b0c5dff74fb8f7a2d5d9eec25f47278d758&"; 

const CASHAPP_LINK = "https://cash.app/$entheos2026"; 
const PAYPAL_LINK = "https://paypal.me/yourname"; 

// DISCORD WEBHOOK INTEGRATION
const DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/1475922255400796264/5ljfeP-AOmxDV5XMlDOVZavenYo3P-K4iJ_MOMADkSmCimQ0D9zSp04EZVxGpF7dyE48"; 

// MANAGER CREDENTIALS
const ADMIN_EMAILS = ["clipzzxx123@gmail.com", "djtate2011@gmail.com"]; 
const ADMIN_PASS = "092311Kbs";

// --- LOGO COMPONENT ---
const StoreLogo = ({ className = "w-11 h-11" }) => (
  <div className={`${className} bg-white rounded-2xl flex items-center justify-center overflow-hidden shadow-sm relative border border-white/10 shrink-0`}>
    <img 
      src={LOGO_IMAGE} 
      alt={`${SITE_NAME} Logo`}
      className="w-full h-full object-cover z-10"
      onError={(e) => { e.target.style.display = 'none'; }}
    />
    <span className="text-black font-black text-xl absolute inset-0 flex items-center justify-center pointer-events-none uppercase">
      {SITE_NAME.charAt(0)}
    </span>
  </div>
);

const PACKAGES = [
  { id: 'diamond', name: 'Full Locker', price: 15.00, status: 'Premium Access', image: 'Diamond.png', desc: 'Full locker access with an exclusive status in our community!' },
  { id: 'og', name: 'OG Package', price: 10.00, status: 'Available', image: 'OG package.png', desc: 'Unlock unique outfits and reduce your waiting time.' },
  { id: 'fncs', name: 'FNCS Pack', price: 7.00, status: 'Available', image: 'FNCS.png', desc: 'The ultimate competitive package for pro supporters.' },
  { id: 'gaming', name: 'Gaming Series', price: 8.00, status: 'In Stock', image: 'Gaming Series.png', desc: 'Complete set of classic series icons for your profile.' },
  { id: 'gliders', name: 'Glorious Gliders', price: 5.00, status: 'Available', image: 'Glorius Gliders.png', desc: 'Style your entry with limited edition community gliders.' }
];

const App = () => {
  // Global States
  const [fbUser, setFbUser] = useState(null);
  const [currentUserData, setCurrentUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]); 

  // UI States
  const [view, setView] = useState('home'); 
  const [authMode, setAuthMode] = useState('signup'); 
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Signup States
  const [usernameInput, setUsernameInput] = useState('');
  const [discordInput, setDiscordInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  // Checkout States
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentStep, setPaymentStep] = useState(1); 
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cashapp'); 
  const [linkClicked, setLinkClicked] = useState(false);
  const [paymentProof, setPaymentProof] = useState('');
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [orderStatus, setOrderStatus] = useState('none'); 

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  // --- (1) AUTHENTICATION ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) { console.error("Database connection lost"); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setFbUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- (2) DATABASE SYNC ---
  useEffect(() => {
    if (!fbUser) return;
    
    const accRef = collection(db, 'artifacts', appId, 'public', 'data', 'accounts');
    const unsubAcc = onSnapshot(accRef, (snap) => {
      const data = snap.docs.map(d => d.data());
      const active = data.filter(u => (u?.orders || 0) > 0);
      setLeaderboard(active.sort((a, b) => (b?.totalDonated || 0) - (a?.totalDonated || 0)));
    });

    const revRef = collection(db, 'artifacts', appId, 'public', 'data', 'reviews');
    const unsubRev = onSnapshot(revRef, (snap) => {
      const data = snap.docs.map(d => d.data());
      setReviews(data.sort((a, b) => (b?.timestamp?.seconds || 0) - (a?.timestamp?.seconds || 0)));
    });

    const logsRef = collection(db, 'artifacts', appId, 'public', 'data', 'order_logs');
    const unsubLogs = onSnapshot(logsRef, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setPendingOrders(data.filter(o => o.status === 'pending'));
    });

    return () => { unsubAcc(); unsubRev(); unsubLogs(); };
  }, [fbUser]);

  // --- (3) OWNERSHIP LIVE SYNC ---
  useEffect(() => {
    if (!fbUser || !currentUserData?.email) return;
    const emailKey = currentUserData.email.toLowerCase().trim().replace(/[.#$[\]]/g, '_');
    const userDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'accounts', emailKey);
    const unsub = onSnapshot(userDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCurrentUserData(prev => ({ ...prev, ...data }));
      }
    });
    return () => unsub();
  }, [fbUser, currentUserData?.email]);

  // --- (4) LIVE PAYMENT MONITOR ---
  useEffect(() => {
    if (!activeOrderId || !fbUser) return;
    const orderDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'order_logs', activeOrderId);
    const unsub = onSnapshot(orderDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.status === 'verified') {
          setOrderStatus('verified');
          setPaymentStep(3);
        } else if (data.status === 'declined') {
          setOrderStatus('declined');
        }
      }
    });
    return () => unsub();
  }, [activeOrderId, fbUser]);

  const averageRating = useMemo(() => {
    if (!reviews || reviews.length === 0) return "5.00";
    const total = reviews.reduce((sum, r) => sum + (r?.rating || 0), 0);
    return (total / reviews.length).toFixed(2);
  }, [reviews]);

  const isOwned = (pkgName) => {
    return currentUserData?.ownedPackages?.includes(pkgName);
  };

  // --- HANDLERS ---
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!fbUser) return;
    setAuthError('');
    setIsAuthenticating(true);

    const emailKey = emailInput.toLowerCase().trim().replace(/[.#$[\]]/g, '_');
    const accountRef = doc(db, 'artifacts', appId, 'public', 'data', 'accounts', emailKey);

    try {
      const snap = await getDoc(accountRef);
      if (authMode === 'signup') {
        if (snap.exists()) {
          setAuthError('Email already registered.');
        } else {
          const newUser = {
            username: usernameInput.trim() || 'Supporter',
            discordUsername: discordInput.trim() || 'N/A',
            email: emailInput.toLowerCase().trim(),
            password: passwordInput,
            totalDonated: 0,
            orders: 0,
            ownedPackages: [],
            joined: new Date().toISOString()
          };
          await setDoc(accountRef, newUser);
          setCurrentUserData(newUser);
          setView('home');
        }
      } else {
        if (!snap.exists()) {
          setAuthError('Account not found.');
        } else {
          const data = snap.data();
          if (data.password === passwordInput) {
            setCurrentUserData(data);
            setView('home');
          } else {
            setAuthError('Incorrect password.');
          }
        }
      }
    } catch (err) { setAuthError('Sync failed.'); }
    finally { setIsAuthenticating(false); }
  };

  const handleLogout = () => {
    setCurrentUserData(null);
    setView('home');
    setAuthMode('signin');
  };

  const openPaymentLink = () => {
    const link = paymentMethod === 'cashapp' ? CASHAPP_LINK : PAYPAL_LINK;
    window.open(link, '_blank');
    setLinkClicked(true);
  };

  const handleSendProof = async () => {
    if (!currentUserData || !paymentProof.trim()) return;
    setIsProcessing(true);
    try {
      const orderLogRef = collection(db, 'artifacts', appId, 'public', 'data', 'order_logs');
      const newOrder = await addDoc(orderLogRef, {
        username: currentUserData.username,
        discordUsername: currentUserData.discordUsername || 'Unknown',
        email: currentUserData.email,
        item: selectedProduct.name,
        cost: selectedProduct.price,
        method: paymentMethod,
        proof: paymentProof,
        status: 'pending',
        timestamp: serverTimestamp()
      });
      setActiveOrderId(newOrder.id);
      setOrderStatus('pending');
    } catch (e) { console.error("Submit failed"); }
    finally { setIsProcessing(false); }
  };

  const handleApprovePayment = async (order) => {
    try {
      const orderRef = doc(db, 'artifacts', appId, 'public', 'data', 'order_logs', order.id);
      await updateDoc(orderRef, { status: 'verified' });

      const emailKey = order.email.replace(/[.#$[\]]/g, '_');
      const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'accounts', emailKey);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        await updateDoc(userRef, {
          totalDonated: (data.totalDonated || 0) + order.cost,
          orders: (data.orders || 0) + 1,
          ownedPackages: arrayUnion(order.item)
        });
      }

      if (DISCORD_WEBHOOK_URL) {
        await fetch(DISCORD_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: "Nightfall Guard",
            avatar_url: LOGO_IMAGE,
            content: `🔓 **NEW AUTHORIZATION GRANTED!**`,
            embeds: [{
              title: `Payment Confirmed by ${currentUserData?.username || 'Manager'}`,
              description: "Full Locker access has been authorized for this user.",
              color: 3066993,
              fields: [
                { name: "User", value: order.username, inline: false },
                { name: "Discord", value: order.discordUsername, inline: false },
                { name: "Package", value: order.item, inline: false },
                { name: "Paid", value: `$${order.cost.toFixed(2)}`, inline: false },
                { name: "Proof", value: order.proof, inline: false }
              ],
              footer: { text: "Nightfall Automated Security" },
              timestamp: new Date().toISOString()
            }]
          })
        });
      }
    } catch (e) { console.error("Verification logic failed"); }
  };

  const handleDeclinePayment = async (order) => {
    try {
      const orderRef = doc(db, 'artifacts', appId, 'public', 'data', 'order_logs', order.id);
      await updateDoc(orderRef, { status: 'declined' });

      if (DISCORD_WEBHOOK_URL) {
        await fetch(DISCORD_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: "Nightfall Guard",
            avatar_url: LOGO_IMAGE,
            content: `⛔ **ORDER DECLINED / REJECTED**`,
            embeds: [{
              title: `Proof Rejected by ${currentUserData?.username || 'Manager'}`,
              description: "The payment proof provided was invalid or money was not received.",
              color: 15158332,
              fields: [
                { name: "User", value: order.username, inline: true },
                { name: "Discord", value: order.discordUsername, inline: true },
                { name: "Item", value: order.item, inline: true },
                { name: "Proof Sent", value: order.proof, inline: false }
              ],
              footer: { text: "Nightfall Rejection Log" },
              timestamp: new Date().toISOString()
            }]
          })
        });
      }
    } catch (e) { console.error("Decline logic failed"); }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewText.trim() || !currentUserData) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'reviews'), {
        user: currentUserData?.username || 'Member',
        text: reviewText,
        rating: reviewRating,
        timestamp: serverTimestamp()
      });
      setReviewText('');
      setShowReviewForm(false);
    } catch (e) { console.error("Review failed to save"); }
  };

  if (loading) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="text-green-500 animate-spin" size={40} /></div>;

  if (!currentUserData) return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4 text-white font-sans">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-green-500/5 rounded-full blur-[120px]" />
      <div className="w-full max-w-md z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-10 px-4">
          <div className="flex justify-center mb-6"><StoreLogo className="w-20 h-20 shadow-2xl" /></div>
          <h1 className="text-4xl font-black tracking-tight uppercase italic text-green-500">{SITE_NAME}</h1>
          <p className="text-white/40 text-sm mt-1 italic tracking-widest uppercase font-bold">{authMode === 'signup' ? 'Create a profile' : 'Welcome back'}</p>
        </div>
        <div className="bg-[#121212] border border-white/5 rounded-[2.5rem] p-6 sm:p-10 space-y-6 shadow-2xl relative overflow-hidden">
          {isAuthenticating && <div className="absolute inset-0 bg-black/60 z-20 flex items-center justify-center"><Loader2 className="text-green-500 animate-spin" /></div>}
          {authError && <div className="flex items-center gap-3 p-4 rounded-2xl border border-red-400/10 bg-red-400/5 text-red-400 text-xs font-bold animate-in shake"><AlertCircle size={16}/> {authError}</div>}
          <form onSubmit={handleAuthSubmit} className="space-y-5">
            {authMode === 'signup' && (
              <>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/20 tracking-widest italic ml-2">Username</label>
                  <input required value={usernameInput} onChange={e => setUsernameInput(e.target.value)} type="text" placeholder="Username" className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-green-500/50 text-sm" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/20 tracking-widest italic ml-2">Discord</label>
                  <input required value={discordInput} onChange={e => setDiscordInput(e.target.value)} type="text" placeholder="User#0000" className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-green-500/50 text-sm" />
                </div>
              </>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-white/20 tracking-widest italic ml-2">Email</label>
              <input required value={emailInput} onChange={e => setEmailInput(e.target.value)} type="email" placeholder="email@example.com" className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-green-500/50 text-sm" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-white/20 tracking-widest italic ml-2">Password</label>
              <div className="relative">
                <input required value={passwordInput} onChange={e => setPasswordInput(e.target.value)} type={showPassword ? "text" : "password"} placeholder="••••••••" className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-green-500/50 text-sm pr-14" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-green-500 transition-colors"><Eye size={20} /></button>
              </div>
            </div>
            <button type="submit" className="w-full bg-green-500 hover:bg-green-400 text-black font-black py-4 rounded-2xl transition-all shadow-xl active:scale-95 italic uppercase tracking-widest">
              {authMode === 'signup' ? 'CREATE' : 'LOGIN'}
            </button>
          </form>
        </div>
        <button onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')} className="w-full text-center mt-8 text-white/30 text-[10px] font-black hover:text-green-500 tracking-[0.2em] uppercase italic">
          {authMode === 'signin' ? 'REGISTER ACCOUNT' : 'BACK TO LOGIN'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-green-500/30 animate-in fade-in duration-700 overflow-x-hidden">
      
      {showCheckout && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-black/95 backdrop-blur-sm">
          <div className="bg-[#121212] border border-white/10 w-full max-w-xl rounded-[2.5rem] overflow-hidden shadow-2xl relative">
            <div className="p-6 sm:p-8 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-4"><StoreLogo className="w-10 h-10 rounded-xl" /><h2 className="text-xl font-black uppercase italic text-green-500 tracking-tight">Checkout</h2></div>
              <button onClick={() => { setShowCheckout(false); setLinkClicked(false); setOrderStatus('none'); setActiveOrderId(null); }} className="text-white/20 hover:text-white p-2 rounded-xl transition-all"><X size={20} /></button>
            </div>
            
            <div className="p-6 sm:p-10">
              {paymentStep === 1 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 text-center">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input type="text" placeholder="First Name" className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-green-500/50 text-sm" />
                    <input type="text" placeholder="Last Name" className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-green-500/50 text-sm" />
                  </div>
                  <button onClick={() => setPaymentStep(2)} className="w-full bg-green-500 hover:bg-green-400 text-black font-black py-4 rounded-2xl italic uppercase tracking-widest shadow-lg flex items-center justify-center gap-2">NEXT <ArrowRight size={18}/></button>
                </div>
              )}
              
              {paymentStep === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 text-center">
                  {orderStatus === 'none' ? (
                    <>
                      <div className="flex flex-col gap-3 text-left">
                        <button onClick={() => { setPaymentMethod('cashapp'); setLinkClicked(false); }} className={`flex items-center justify-between p-5 rounded-[1.5rem] border transition-all ${paymentMethod === 'cashapp' ? 'bg-green-500/10 border-green-500/50 text-green-400' : 'bg-white/[0.02] border-white/10 text-white/40'}`}>
                          <div className="flex items-center gap-4"><DollarSign size={20}/><span className="font-black uppercase italic text-sm tracking-widest">Cash App</span></div>
                          {paymentMethod === 'cashapp' && <CheckCircle2 size={18}/>}
                        </button>
                        <button onClick={() => { setPaymentMethod('paypal'); setLinkClicked(false); }} className={`flex items-center justify-between p-5 rounded-[1.5rem] border transition-all ${paymentMethod === 'paypal' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-white/[0.02] border-white/10 text-white/40'}`}>
                          <div className="flex items-center gap-4"><Send size={20}/><span className="font-black uppercase italic text-sm tracking-widest">PayPal</span></div>
                          {paymentMethod === 'paypal' && <CheckCircle2 size={18}/>}
                        </button>
                      </div>

                      <div className="bg-white/[0.02] p-6 rounded-[2rem] border border-white/5 space-y-5 shadow-inner">
                        <button onClick={() => { const link = paymentMethod === 'cashapp' ? CASHAPP_LINK : PAYPAL_LINK; window.open(link, '_blank'); setLinkClicked(true); }} className={`w-full py-4 rounded-xl font-black italic uppercase tracking-widest transition-all flex items-center justify-center gap-3 border ${linkClicked ? 'bg-white/5 border-white/10 text-white/40' : 'bg-white text-black border-white'}`}>
                          {linkClicked ? 'PORTAL OPENED' : `OPEN ${paymentMethod.toUpperCase()} LINK`} <ExternalLink size={16}/>
                        </button>
                        {linkClicked && (
                          <div className="space-y-4 pt-4 border-t border-white/5 animate-in slide-in-from-bottom-4">
                            <input value={paymentProof} onChange={e => setPaymentProof(e.target.value)} type="text" placeholder="Transaction ID or Tag" className="w-full bg-black/40 border border-white/10 rounded-xl py-4 px-6 focus:outline-none focus:border-green-500/50 font-black italic text-sm text-center" />
                            <button onClick={handleSendProof} className="w-full bg-green-500 hover:bg-green-600 text-black font-black py-4 rounded-xl italic uppercase tracking-widest shadow-xl">I HAVE SENT PAYMENT</button>
                          </div>
                        )}
                      </div>
                    </>
                  ) : orderStatus === 'pending' ? (
                    <div className="py-12 space-y-6">
                      <Loader2 size={60} className="text-green-500 animate-spin mx-auto" />
                      <h2 className="text-2xl font-black uppercase italic text-green-500 tracking-tighter text-center">Verifying...</h2>
                      <p className="text-white/30 text-[11px] font-bold uppercase italic max-w-xs mx-auto text-center leading-relaxed">
                        Validation in progress. Screen will update automatically once verified by Manager.
                      </p>
                    </div>
                  ) : orderStatus === 'declined' ? (
                    <div className="py-12 space-y-6 animate-in zoom-in-95 text-center">
                      <XCircle size={70} className="text-red-500 mx-auto" />
                      <h2 className="text-2xl font-black uppercase italic text-red-500 tracking-tighter">Payment Rejected</h2>
                      <p className="text-white/50 text-[11px] font-bold uppercase italic max-w-xs mx-auto text-center leading-relaxed">
                        Your proof was invalid or money was not received. Please contact support or try again with a valid transaction.
                      </p>
                      <button onClick={() => { setOrderStatus('none'); setLinkClicked(false); setPaymentProof(''); }} className="w-full bg-white/5 py-4 rounded-xl font-black uppercase italic tracking-widest hover:bg-white/10 transition-all">TRY AGAIN</button>
                    </div>
                  ) : null}
                </div>
              )}
              
              {paymentStep === 3 && (
                <div className="text-center py-10 space-y-6">
                  <CheckCircle2 size={70} className="text-green-500 mx-auto animate-bounce" />
                  <h2 className="text-3xl font-black uppercase italic text-green-500">Ownership Granted!</h2>
                  <button onClick={() => { setShowCheckout(false); setView('home'); setLinkClicked(false); setOrderStatus('none'); }} className="w-full bg-green-500 py-4 rounded-xl text-black font-black uppercase italic tracking-widest transition-all">RETURN TO STORE</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-white/5 bg-[#121212]/50 backdrop-blur-md sticky top-0 z-50 px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-5 cursor-pointer" onClick={() => setView('home')}>
            <StoreLogo className="w-14 h-14" />
            <h1 className="text-3xl font-black italic uppercase text-white/95">{SITE_NAME}</h1>
          </div>
          <div className="flex items-center justify-center gap-10 text-center">
            <div className="space-y-1"><div className="text-2xl font-black text-white">{leaderboard.reduce((a,c) => a + (c?.orders || 0), 0)}</div><div className="text-[9px] text-green-500 uppercase font-black italic tracking-widest opacity-60">Sales</div></div>
            <div className="space-y-1 border-x border-white/5 px-10"><div className="text-2xl font-black text-white">{leaderboard.length}</div><div className="text-[9px] text-green-500 uppercase font-black italic tracking-widest opacity-60">Buyers</div></div>
            <div className="space-y-1"><div className="text-2xl font-black text-green-400">{averageRating}</div><div className="text-[9px] text-green-500 uppercase font-black italic tracking-widest opacity-60">Rating</div></div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 flex flex-wrap items-center justify-between gap-6 border-t border-white/5 mt-6 px-4">
          <nav className="flex items-center gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {['home', 'reviews', 'panel', 'manage'].map(v => {
              const isAdmin = ADMIN_EMAILS.includes(currentUserData?.email?.toLowerCase().trim());
              if (v === 'manage' && !isAdmin) return null;
              return (
                <button key={v} onClick={() => setView(v)} className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${view === v ? 'bg-green-500/10 text-green-500 border border-green-500/20 shadow-lg' : 'text-white/30 hover:text-white'}`}>
                  {v === 'home' ? 'Store' : v === 'panel' ? 'Leaderboard' : v === 'manage' ? 'Manage' : 'Reviews'}
                </button>
              );
            })}
          </nav>
          <div className="flex items-center gap-4 bg-white/[0.02] border border-white/5 px-5 py-2 rounded-xl">
             <div className="text-[10px] font-black text-white/30 uppercase italic tracking-widest truncate max-w-[120px]">{currentUserData?.username || 'GUEST'}</div>
             <button onClick={handleLogout} className="text-red-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-red-400 transition-all italic">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {view === 'home' && (
          <div className="animate-in fade-in duration-700">
            <div className="relative mb-12">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/10" size={22} />
              <input type="text" placeholder="Find exclusive locker items..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-[#121212] border border-white/5 rounded-[2rem] py-6 pl-16 pr-6 focus:outline-none focus:border-green-500/20 font-medium shadow-2xl" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {PACKAGES.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).map((pkg) => {
                const owned = isOwned(pkg.name);
                return (
                  <div key={pkg.id} onClick={() => { setSelectedProduct(pkg); setView('product'); setPaymentStep(1); }} className="group bg-[#121212] border border-white/5 rounded-[2.5rem] overflow-hidden cursor-pointer hover:border-green-500/30 transition-all duration-500 shadow-2xl relative">
                    <div className="aspect-[4/3] relative overflow-hidden bg-[#1a1a1a]">
                      <img src={pkg.image} className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-all duration-700" onError={e => {e.target.onerror=null; e.target.src="https://images.unsplash.com/photo-1634157703702-3c124b455499?w=400&q=80"}} />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-transparent to-transparent opacity-60" />
                      {owned && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px] animate-in zoom-in-95 duration-500">
                           <div className="bg-green-500 text-black p-4 rounded-full shadow-[0_0_40px_rgba(34,197,94,0.3)]"><BadgeCheck size={48} /></div>
                        </div>
                      )}
                    </div>
                    <div className="p-8">
                      <h3 className="text-xl font-black italic uppercase group-hover:text-green-400 transition-colors">{pkg.name}</h3>
                      <div className="text-[9px] text-white/20 mb-6 font-black uppercase tracking-[0.3em] italic">{pkg.status}</div>
                      <div className="flex items-center justify-between">
                        <span className="text-green-500 text-2xl font-black italic">${pkg.price.toFixed(2)}</span>
                        <div className={`p-3 rounded-2xl transition-all ${owned ? 'bg-green-500/10 text-green-500' : 'bg-white/5 group-hover:bg-green-500 group-hover:text-black'}`}>
                          {owned ? <Check size={20} /> : <ArrowRight size={20} />}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'product' && selectedProduct && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <button onClick={() => setView('home')} className="flex items-center gap-3 text-white/30 hover:text-green-500 transition-all mb-10 text-[11px] font-black uppercase italic tracking-widest"><ArrowLeft size={16}/> BACK</button>
            <div className="flex flex-col lg:flex-row gap-10 lg:gap-16">
              <div className="flex-1 space-y-10">
                <div className="flex items-center justify-between">
                   <h2 className="text-3xl sm:text-5xl font-black tracking-tighter text-white italic uppercase">{selectedProduct?.name}</h2>
                   {isOwned(selectedProduct.name) && <span className="bg-green-500/10 border border-green-500/20 text-green-500 px-6 py-2 rounded-2xl font-black uppercase italic tracking-[0.2em] text-xs">UNLOCKED</span>}
                </div>
                <div className="aspect-video rounded-[3rem] overflow-hidden bg-white/5 border border-white/10 shadow-3xl"><img src={selectedProduct?.image} className="w-full h-full object-cover opacity-90" onError={e => {e.target.onerror=null; e.target.src="https://images.unsplash.com/photo-1634157703702-3c124b455499?w=800&q=80"}} /></div>
                <div className="bg-[#121212] border border-white/5 rounded-[3rem] p-10 sm:p-16 shadow-2xl text-white/60">
                   <h4 className="text-xs font-black text-green-500 uppercase tracking-widest italic flex items-center gap-3 mb-6"><Terminal size={16}/> DOCUMENTATION</h4>
                   <p className="italic text-lg sm:text-xl leading-relaxed text-white/80 font-medium italic italic">"{selectedProduct?.desc}"</p>
                </div>
              </div>
              <div className="lg:w-[460px]">
                <div className="bg-[#121212] border border-white/10 rounded-[3rem] p-10 sm:p-14 sticky top-32 shadow-3xl text-center">
                  <div className="text-4xl sm:text-6xl font-black text-white tracking-tighter mb-12 italic text-center">${selectedProduct?.price.toFixed(2)}</div>
                  {isOwned(selectedProduct.name) ? (
                    <div className="space-y-6">
                       <div className="bg-green-500/5 border border-green-500/10 p-12 rounded-[2.5rem] flex flex-col items-center gap-4"><CheckCircle2 size={50} className="text-green-500" /><div className="font-black italic uppercase text-xs tracking-widest text-green-500">Package Owned</div></div>
                       <button onClick={() => setView('home')} className="w-full bg-white/5 hover:bg-white/10 text-white/40 font-black py-4 rounded-2xl transition-all uppercase italic tracking-widest text-sm">Back to Store</button>
                    </div>
                  ) : (
                    <button onClick={() => { setPaymentStep(1); setShowCheckout(true); }} className="w-full bg-green-500 hover:bg-green-600 text-black font-black py-8 rounded-[2rem] transition-all text-2xl shadow-2xl active:scale-[0.97] uppercase italic tracking-widest shadow-green-500/10 flex items-center justify-center gap-4">
                      <ArrowRight size={24}/> BUY NOW
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'manage' && ADMIN_EMAILS.includes(currentUserData?.email?.toLowerCase().trim()) && (
          <div className="animate-in fade-in duration-700 max-w-5xl mx-auto px-6 sm:px-0">
             <div className="text-center mb-16 px-4">
              <ShieldCheck className="text-green-500 mx-auto mb-6" size={60} />
              <h2 className="text-4xl sm:text-5xl font-black uppercase italic text-green-500">Manager Dashboard</h2>
              <p className="text-white/20 text-[10px] mt-3 uppercase tracking-widest font-bold italic text-center">Approve or Decline authorizations</p>
            </div>
            <div className="space-y-6">
              {pendingOrders.length === 0 ? <div className="p-20 text-center bg-[#121212] border border-white/5 rounded-[3rem] opacity-30 font-black uppercase tracking-widest italic">No pending authorizations...</div> : pendingOrders.map((order) => (
                  <div key={order.id} className="bg-[#121212] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 animate-in slide-in-from-bottom-2 text-center md:text-left">
                    <div className="space-y-2 flex-1">
                       <div className="font-black uppercase italic text-xl text-white">{order.username}</div>
                       <div className="text-[10px] text-white/30 font-bold uppercase tracking-widest italic">{order.item} (${order.cost.toFixed(2)})</div>
                       <div className="flex flex-wrap gap-4 mt-4 justify-center md:justify-start">
                          <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/5"><span className="text-green-500 font-black text-[11px] italic uppercase tracking-widest flex items-center gap-2"><Sparkles size={12}/> PROOF: {order.proof}</span></div>
                          <div className="bg-blue-500/10 px-4 py-2 rounded-xl border border-blue-500/10"><span className="text-blue-400 font-black text-[11px] italic uppercase tracking-widest flex items-center gap-2"><MessageCircle size={12}/> {order.discordUsername}</span></div>
                       </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                       <button onClick={() => handleDeclinePayment(order)} className="px-8 py-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 font-black rounded-2xl italic uppercase tracking-widest transition-all">DECLINE</button>
                       <button onClick={() => handleApprovePayment(order)} className="px-10 py-4 bg-green-500 hover:bg-green-600 text-black font-black rounded-2xl italic uppercase tracking-widest shadow-lg active:scale-95 transition-all">APPROVE & NOTIFY</button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {view === 'reviews' && (
          <div className="animate-in fade-in duration-700 max-w-4xl mx-auto px-6 sm:px-0">
            <div className="flex items-center justify-between mb-12">
              <div><h2 className="text-3xl font-black tracking-tight uppercase italic text-green-500">Reviews</h2><p className="text-white/20 text-[10px] italic uppercase tracking-[0.3em] font-bold mt-1">Community Feedback</p></div>
              <button onClick={() => setShowReviewForm(!showReviewForm)} className="p-4 bg-green-500 hover:bg-green-600 rounded-2xl shadow-xl transition-all active:scale-95 shadow-green-500/10"><Plus className="text-black" size={24} /></button>
            </div>
            {showReviewForm && (
              <form onSubmit={handleReviewSubmit} className="bg-[#121212] border border-green-500/20 rounded-[2.5rem] p-8 mb-12 animate-in slide-in-from-top-4 mx-6 sm:mx-0 shadow-2xl">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
                  <h4 className="font-black text-xs uppercase italic tracking-widest text-green-500 text-center sm:text-left">Rate your experience</h4>
                  <div className="flex gap-3">
                    {[1,2,3,4,5].map(s => (
                      <button type="button" key={s} onClick={() => setReviewRating(s)} className={`transition-all transform hover:scale-110 ${reviewRating >= s ? 'text-yellow-400' : 'text-white/10'}`}>
                        <Star size={24} fill={reviewRating >= s ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea required value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Type your experience..." className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-6 min-h-[140px] focus:outline-none focus:border-green-500/30 text-sm italic mb-6 shadow-inner" />
                <button type="submit" className="w-full bg-green-500 hover:bg-green-400 text-black font-black py-4 rounded-2xl italic uppercase tracking-widest shadow-lg">SUBMIT REVIEW</button>
              </form>
            )}
            <div className="space-y-6">
              {reviews.length === 0 ? <div className="p-20 text-center bg-[#121212] border border-white/5 rounded-[3rem] opacity-30 font-black uppercase tracking-widest italic text-center">Awaiting community feedback...</div> : reviews.map((r, idx) => (
                <div key={idx} className="bg-[#121212] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl hover:border-white/10 transition-all duration-300 animate-in slide-in-from-bottom-2">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center text-green-500 font-black text-sm italic border border-green-500/20">{r?.user?.[0] || '?'}</div>
                      <div><div className="font-black uppercase italic text-base">{r?.user || 'Member'}</div><div className="text-[10px] text-white/20 font-black uppercase tracking-[0.2em] italic">Verified Member</div></div>
                    </div>
                    <div className="flex gap-1.5 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                      {[...Array(5)].map((_, i) => (<Star key={i} size={14} className={i < (r?.rating || 0) ? "text-yellow-400" : "text-white/10"} fill={i < (r?.rating || 0) ? "currentColor" : "none"} />))}
                    </div>
                  </div>
                  <p className="text-white/70 italic font-medium leading-relaxed text-lg px-2">"{r?.text || ''}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'panel' && (
          <div className="animate-in fade-in duration-700 max-w-5xl mx-auto px-6 sm:px-0">
            <div className="text-center mb-16 px-4">
              <Trophy className="text-yellow-400 mx-auto mb-6 shadow-yellow-500/20 shadow-2xl" size={60} />
              <h2 className="text-4xl sm:text-5xl font-black tracking-tighter uppercase italic text-green-500">LEADERBOARD</h2>
              <p className="text-white/20 text-[10px] mt-3 uppercase tracking-widest font-bold italic text-center">Top Supporters in Real-Time</p>
            </div>
            <div className="bg-[#121212] border border-white/5 rounded-[2.5rem] sm:rounded-[4rem] overflow-hidden shadow-2xl">
              <div className="grid grid-cols-3 px-8 sm:px-12 py-8 border-b border-white/5 bg-white/[0.02] text-[10px] font-black uppercase tracking-[0.3em] text-white/20 italic"><span>Supporter</span><span className="text-center">Total Value</span><span className="text-right">Activity</span></div>
              <div className="divide-y divide-white/5">
                {leaderboard.length === 0 ? <div className="p-20 text-center text-white/10 font-black uppercase tracking-widest italic text-center">Awaiting contributor database...</div> : leaderboard.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-3 px-8 sm:px-12 py-8 sm:py-10 items-center hover:bg-white/[0.02] transition-all group">
                    <div className="flex items-center gap-4 sm:gap-6"><span className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${idx === 0 ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-400/20' : 'bg-white/5 text-white/30'}`}>{idx + 1}</span><span className="font-black truncate uppercase italic text-base sm:text-lg group-hover:text-green-400 transition-colors">{item?.username || 'Anonymous'}</span></div>
                    <div className="text-center font-mono font-black text-green-400 text-lg sm:text-xl italic tracking-tighter uppercase">${(item?.totalDonated || 0).toFixed(2)}</div>
                    <div className="text-right font-mono font-bold text-white/30 text-base sm:text-lg italic">{item?.orders || 0} Orders</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-white/5 mt-32 bg-[#0a0a0a] py-16 sm:py-24 text-center text-white/20 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.4em]">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-12 sm:gap-16">
          <div className="flex items-center gap-6"><StoreLogo className="w-12 h-12 grayscale opacity-30" /><span className="italic tracking-[0.2em]">© {SITE_NAME} PROJECT 2026</span></div>
          <div className="flex flex-col sm:flex-row gap-8 sm:gap-16 items-center italic text-center"><a href="#" className="hover:text-green-500 transition-colors tracking-[0.2em]">TERMS</a><a href="#" className="hover:text-green-500 transition-colors tracking-[0.2em]">DISCORD</a></div>
        </div>
      </footer>
    </div>
  );
};

export default App;