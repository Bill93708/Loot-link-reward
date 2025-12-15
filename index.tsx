import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { NewsCategory, NewsItem, UserState, Toast } from './types';
import { fetchNewsForCategory } from './services/geminiService';
import { marked } from 'marked';

// --- Components ---

const Icons = {
  Gift: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>,
  Newspaper: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8Z"/></svg>,
  Coin: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/></svg>,
  Archive: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>,
  Check: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  X: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>,
  Loader: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  ExternalLink: () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
};

const NEWS_COST = 10;

const App = () => {
  // State
  const [userState, setUserState] = useState<UserState>(() => {
    const saved = localStorage.getItem('lootlink_user');
    return saved ? JSON.parse(saved) : { points: 0, redeemedCodes: [], newsHistory: [] };
  });

  const [activeTab, setActiveTab] = useState<'redeem' | 'rewards' | 'library'>('rewards');
  const [code, setCode] = useState('');
  const [loadingCategory, setLoadingCategory] = useState<NewsCategory | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('lootlink_user', JSON.stringify(userState));
  }, [userState]);

  // Toast Helper
  const showToast = (message: string, type: Toast['type']) => {
    const id = Math.random().toString(36);
    setToast({ id, message, type });
    setTimeout(() => setToast(current => current?.id === id ? null : current), 3000);
  };

  // Actions
  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();

    // Regex: Capital letters and numbers only, at least 5 characters
    const isValidFormat = /^[A-Z0-9]{5,}$/.test(cleanCode);

    if (!isValidFormat) {
      showToast("Invalid format. Use UPPERCASE letters & numbers (min 5 chars).", "error");
      return;
    }

    if (userState.redeemedCodes.includes(cleanCode)) {
      showToast("Code already redeemed!", "error");
      return;
    }

    // Simulate Network Delay
    setTimeout(() => {
        setUserState(prev => ({
            ...prev,
            points: prev.points + 10,
            redeemedCodes: [...prev.redeemedCodes, cleanCode]
        }));
        setCode('');
        showToast("Success! 10 Points added.", "success");
    }, 500);
  };

  const handleBuyNews = async (category: NewsCategory) => {
    if (userState.points < NEWS_COST) {
      showToast(`Not enough points! Need ${NEWS_COST}.`, "error");
      return;
    }

    setLoadingCategory(category);
    try {
      const newsItem = await fetchNewsForCategory(category);
      
      setUserState(prev => ({
        ...prev,
        points: prev.points - NEWS_COST,
        newsHistory: [newsItem, ...prev.newsHistory]
      }));
      
      setSelectedNews(newsItem);
      showToast("News unlocked successfully!", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to fetch news. Please try again.", "error");
    } finally {
      setLoadingCategory(null);
    }
  };

  const categories = Object.values(NewsCategory);

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-dark/80 backdrop-blur-md border-b border-gray-800 p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-primary/20 p-2 rounded-lg text-primary">
              <Icons.Gift />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">
              LootLink
            </h1>
          </div>
          <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-full border border-gray-700">
            <span className="text-yellow-400"><Icons.Coin /></span>
            <span className="font-bold text-lg">{userState.points}</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-8">

        {/* Navigation Tabs (Mobile Bottom, Desktop Top) */}
        <nav className="fixed bottom-0 left-0 right-0 bg-dark border-t border-gray-800 p-2 md:relative md:bg-transparent md:border-none md:p-0 z-40">
           <div className="flex justify-around md:justify-start md:gap-4 max-w-4xl mx-auto">
             {[
               { id: 'redeem', label: 'Redeem', icon: <Icons.Gift /> },
               { id: 'rewards', label: 'Rewards', icon: <Icons.Newspaper /> },
               { id: 'library', label: 'Library', icon: <Icons.Archive /> },
             ].map(tab => (
               <button
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id as any)}
                 className={`flex flex-col md:flex-row items-center gap-1 md:gap-2 px-4 py-2 rounded-lg transition-all ${
                   activeTab === tab.id 
                     ? 'text-white bg-primary md:bg-primary/20 md:text-primary' 
                     : 'text-gray-500 hover:text-gray-300'
                 }`}
               >
                 {tab.icon}
                 <span className="text-xs md:text-sm font-medium">{tab.label}</span>
               </button>
             ))}
           </div>
        </nav>

        {/* Content Area */}
        <div className="min-h-[60vh]">
          
          {/* Redeem Tab */}
          {activeTab === 'redeem' && (
            <div className="max-w-md mx-auto mt-10">
              <div className="bg-card p-8 rounded-2xl border border-gray-700 shadow-xl text-center space-y-6">
                <div className="w-16 h-16 bg-secondary/20 text-secondary rounded-full flex items-center justify-center mx-auto">
                   <Icons.Gift />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Redeem Your Code</h2>
                  <p className="text-gray-400 mt-2">Enter your voucher code to add points to your wallet. (Example: GAME2024)</p>
                </div>
                
                <form onSubmit={handleRedeem} className="space-y-4">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="ENTER CODE HERE"
                    className="w-full bg-dark border border-gray-600 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest placeholder:text-gray-600 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase transition-all"
                  />
                  <button 
                    type="submit"
                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-xl transition-all active:scale-95 shadow-lg shadow-primary/25"
                  >
                    Redeem Code
                  </button>
                </form>
                <div className="text-xs text-gray-500">
                  1 Valid Code = 10 Points
                </div>
              </div>
            </div>
          )}

          {/* Rewards Tab */}
          {activeTab === 'rewards' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">News Catalog</h2>
                <span className="text-sm text-gray-400">Unlock latest info for {NEWS_COST} pts</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categories.map((category) => (
                  <div key={category} className="bg-card p-6 rounded-xl border border-gray-700 hover:border-gray-600 transition-all group relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Icons.Newspaper />
                    </div>
                    
                    <h3 className="text-lg font-bold mb-2">{category}</h3>
                    <p className="text-sm text-gray-400 mb-6">
                      Get the absolute latest headlines, updates, and releases for {category}.
                    </p>
                    
                    <button
                      onClick={() => handleBuyNews(category)}
                      disabled={loadingCategory !== null}
                      className={`w-full py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-all ${
                        userState.points >= NEWS_COST 
                          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-900/20' 
                          : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {loadingCategory === category ? (
                        <>
                          <Icons.Loader />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <span>Unlock News</span>
                          <span className="bg-black/20 px-2 py-0.5 rounded text-xs">-{NEWS_COST} Pts</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Library Tab */}
          {activeTab === 'library' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">Your Library</h2>
              {userState.newsHistory.length === 0 ? (
                <div className="text-center py-20 text-gray-500 bg-card/50 rounded-xl border border-dashed border-gray-700">
                  <p>No news unlocked yet.</p>
                  <button onClick={() => setActiveTab('rewards')} className="text-primary hover:underline mt-2">Go to Rewards</button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {userState.newsHistory.map((news) => (
                    <div 
                      key={news.id} 
                      onClick={() => setSelectedNews(news)}
                      className="bg-card p-4 rounded-xl border border-gray-700 hover:border-primary cursor-pointer transition-colors flex justify-between items-center"
                    >
                      <div>
                        <span className="text-xs font-mono text-primary mb-1 block">{news.category}</span>
                        <h3 className="font-bold truncate max-w-[200px] md:max-w-md">{news.title}</h3>
                        <span className="text-xs text-gray-500">{new Date(news.timestamp).toLocaleDateString()}</span>
                      </div>
                      <div className="text-gray-400">
                         <span className="text-sm bg-gray-800 px-3 py-1 rounded-full">Read</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* News Detail Modal */}
      {selectedNews && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-card w-full max-w-2xl max-h-[80vh] rounded-2xl border border-gray-700 shadow-2xl flex flex-col">
            <div className="p-6 border-b border-gray-700 flex justify-between items-start sticky top-0 bg-card z-10 rounded-t-2xl">
              <div>
                <span className="text-sm text-primary font-bold tracking-wider">{selectedNews.category.toUpperCase()}</span>
                <h2 className="text-2xl font-bold mt-1">{selectedNews.title}</h2>
              </div>
              <button 
                onClick={() => setSelectedNews(null)}
                className="p-2 hover:bg-gray-700 rounded-full transition-colors"
              >
                <Icons.X />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <div 
                className="prose prose-invert prose-emerald max-w-none"
                dangerouslySetInnerHTML={{ __html: marked.parse(selectedNews.content) }} 
              />
              
              {selectedNews.sources && selectedNews.sources.length > 0 && (
                <div className="mt-8 pt-6 border-t border-gray-700">
                  <h4 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <Icons.ExternalLink /> Verified Sources
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedNews.sources.map((source, idx) => (
                      <a 
                        key={idx}
                        href={source.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-center gap-2 text-xs bg-dark border border-gray-600 hover:border-primary hover:bg-gray-800 text-gray-300 hover:text-white px-3 py-2 rounded-lg transition-all"
                      >
                        <span className="truncate max-w-[180px] font-medium">{source.title}</span>
                        <span className="text-gray-500 group-hover:text-primary transition-colors">
                          <Icons.ExternalLink />
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-2xl z-[100] flex items-center gap-2 animate-pulse-fast ${
          toast.type === 'success' ? 'bg-secondary text-white' : 
          toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-blue-500 text-white'
        }`}>
          {toast.type === 'success' ? <Icons.Check /> : <Icons.Gift />}
          <span className="font-bold">{toast.message}</span>
        </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
