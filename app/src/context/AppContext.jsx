import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { addBookmark, getBookmarks, removeBookmark } from '../services/api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [bookmarks, setBookmarks] = useState([]);
  const [user, setUser] = useState(null); // null means not logged in
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Monitor auth state changes
  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      const currentSession = data?.session || null;
      setSession(currentSession);
      setUser(currentSession?.user ? {
        uid: currentSession.user.id,
        email: currentSession.user.email,
        name: currentSession.user.user_metadata?.name || currentSession.user.email || 'User'
      } : null);

      if (currentSession?.access_token) {
        try {
          const remoteBookmarks = await getBookmarks();
          if (mounted) {
            setBookmarks(remoteBookmarks);
          }
        } catch (err) {
          if (mounted) setError(err.message);
        }
      } else if (mounted) {
        setBookmarks([]);
      }

      if (mounted) setLoading(false);
    };

    bootstrap();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      console.log('Auth state changed!', _event, !!nextSession?.user);
      setSession(nextSession || null);

      if (nextSession?.user) {
        console.log('User detected, setting user state');
        setUser({
          uid: nextSession.user.id,
          email: nextSession.user.email,
          name: nextSession.user.user_metadata?.name || nextSession.user.email || 'User'
        });
        try {
          console.log('Fetching remote bookmarks...');
          const remoteBookmarks = await getBookmarks();
          setBookmarks(remoteBookmarks);
          console.log('Bookmarks fetched');
        } catch (err) {
          console.error('Error fetching bookmarks:', err);
          setError(err.message);
        }
      } else {
        console.log('No user, clearing state');
        setUser(null);
        setBookmarks([]);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Toggle bookmark standard logic
  const toggleBookmark = async (paperId) => {
    const isRemoving = bookmarks.includes(paperId);
    const nextBookmarks = isRemoving
      ? bookmarks.filter((id) => id !== paperId)
      : [...bookmarks, paperId];

    setBookmarks(nextBookmarks);

    if (!session?.access_token) {
      return;
    }

    try {
      const updated = isRemoving
        ? await removeBookmark(paperId)
        : await addBookmark(paperId);

      if (Array.isArray(updated)) {
        setBookmarks(updated);
      }
    } catch (err) {
      setBookmarks(bookmarks);
      setError(err.message);
      throw err;
    }
  };

  const isBookmarked = (paperId) => bookmarks.includes(paperId);

  // Sign up with email and password
  const signup = async (email, password) => {
    try {
      setError(null);
      const { data, error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) throw authError;
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Sign in with email and password
  const login = async (email, password) => {
    try {
      setError(null);
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Sign out
  const logout = async () => {
    try {
      setError(null);
      await supabase.auth.signOut();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return (
    <AppContext.Provider value={{
      bookmarks,
      toggleBookmark,
      isBookmarked,
      user,
      session,
      signup,
      login,
      logout,
      loading,
      error,
      setError
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
