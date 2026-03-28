'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  User,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function CompleteProfilePage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<string>('Employee');

  useEffect(() => {
    const checkSession = async () => {
      let user = null;
      for (let i = 0; i < 3; i++) {
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          user = data.user;
          break;
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      if (!user) {
        toast.error('Session expired or invalid. Please click the invite link again.');
        router.push('/login');
        return;
      }
      setUserEmail(user.email || '');

      // Fetch temporary role from profile (pre-created during invite)
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      
      if (profile?.role) {
        setUserRole(profile.role);
      }
    };
    checkSession();
  }, [router]);

  const strength = (() => {
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || password.length < 8 || password !== confirmPassword) return;

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No active session.');

      // 1. Update Password
      const { error: pwdError } = await supabase.auth.updateUser({ password });
      if (pwdError) throw pwdError;

      // 2. Update Profile Name and Status
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          full_name: fullName.trim(),
          status: 'active'
        })
        .eq('id', user.id);
      if (profileError) throw profileError;

      // 3. Notify Admins and Managers
      const { data: currentProfile } = await supabase
        .from('profiles')
        .select('workspace_id')
        .eq('id', user.id)
        .single();

      const workspaceId = currentProfile?.workspace_id;

      if (workspaceId) {
        const { data: workspaceMembers } = await supabase
          .from('profiles')
          .select('id, role')
          .eq('workspace_id', workspaceId)
          .in('role', ['Admin', 'Manager']);

        if (workspaceMembers && workspaceMembers.length > 0) {
          const notifications = workspaceMembers.map(member => ({
            user_id: member.id,
            type: 'mention',
            title: 'New Member Joined!',
            content: `${fullName.trim()} has accepted the invitation and joined as ${userRole}.`,
            link: '/team',
            is_read: false
          }));

          await supabase.from('notifications').insert(notifications);
        }
      }

      // 4. Sign out for clean re-login
      await supabase.auth.signOut();
      setIsDone(true);
      toast.success('Account setup complete! Please log in now.');

      setTimeout(() => {
        router.push(`/login?role=${userRole}&name=${encodeURIComponent(fullName.trim())}`);
      }, 2500);
    } catch (err: any) {
      toast.error(err.message || 'Setup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isDone) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 gradient-bg">
        <div className="w-full max-w-md bg-white/90 backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-12 text-center animate-in zoom-in duration-500">
          <div className="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/20">
            <CheckCircle2 className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 font-display">You're in, {fullName.split(' ')[0]}!</h1>
          <p className="text-slate-500 font-medium mb-8">Successfully joined as {userRole}. Redirecting you to login...</p>
          <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-bg relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-white/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <div className="w-full max-w-md bg-white/80 backdrop-blur-xl rounded-[3rem] shadow-2xl border border-white/40 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
        {/* Header Decor */}
        <div className="bg-primary px-8 pt-12 pb-10 text-white text-center relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                <Sparkles className="absolute top-4 right-8 w-12 h-12" />
                <ShieldCheck className="absolute bottom-4 left-8 w-16 h-16" />
             </div>
          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-6 backdrop-blur-md shadow-2xl border border-white/20">
            <User className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Setup Your Account</h1>
          <p className="text-primary-foreground/70 text-sm mt-2 font-medium">Activate your identity & permissions</p>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 bg-black/10 rounded-full text-[10px] font-mono border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {userEmail}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-6">
          {/* Full Name */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Identity Name</label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name (e.g. John Doe)"
                required
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-[1.25rem] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all placeholder:text-slate-300"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Secure Password</label>
            <div className="relative group">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                required
                minLength={8}
                className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-[1.25rem] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all placeholder:text-slate-300"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary transition-all"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {/* Strength Bar */}
            {password.length > 0 && (
              <div className="flex gap-1.5 px-1 pt-1">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={cn(
                      'h-1 flex-1 rounded-full transition-all duration-500',
                      i <= strength 
                        ? (strength < 3 ? 'bg-amber-400' : 'bg-emerald-500') 
                        : 'bg-slate-100'
                    )}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Double Check</label>
            <div className="relative group">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                required
                className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-[1.25rem] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all placeholder:text-slate-300"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary transition-all"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {confirmPassword && password !== confirmPassword && (
              <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider ml-1">Passwords mismatch</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || !fullName.trim() || password.length < 8 || password !== confirmPassword}
            className="w-full bg-primary text-white py-4.5 rounded-[1.5rem] font-bold text-sm tracking-wide hover:bg-primary/90 transition-all shadow-2xl shadow-primary/30 flex items-center justify-center gap-3 group disabled:opacity-50 disabled:grayscale mt-4"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>Complete Setup <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" /></>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
