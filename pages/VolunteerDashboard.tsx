import React, { useState, useEffect, useRef } from 'react';
import Header from '../components/layout/Header';
import { 
  MapPin, 
  Clock, 
  Navigation, 
  Loader2, 
  Activity, 
  RefreshCw,
  Signal,
  Satellite,
  Zap,
  ShieldAlert,
  Target,
  CheckCircle,
  AlertTriangle,
  Send,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../integrations/supabase/client';
import { Incident, Volunteer, VolunteerTaskStatus } from '../types';
import { cn, getSeverityColor, formatDateTime } from '../lib/utils';

const VolunteerDashboard: React.FC = () => {
  const { profile, user, loading, updateProfile } = useAuth();
  const [isAvailable, setIsAvailable] = useState(profile?.is_online ?? true);
  const [missions, setMissions] = useState<Incident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sosActive, setSosActive] = useState(false);
  
  // LIVE LOCATION STATE
  const [gpsStatus, setGpsStatus] = useState<'locked' | 'searching' | 'failed'>('searching');
  const [lastPing, setLastPing] = useState<Date | null>(null);
  const geoWatchId = useRef<number | null>(null);

  // --- START: LIVE LOCATION UPLINK ---
  const transmitPosition = async (lat: number, lng: number) => {
    if (!user?.id || !isAvailable) return;
    try {
      const { error } = await (supabase.from('volunteers') as any)
        .update({ 
          latitude: lat, 
          longitude: lng,
          last_seen: new Date().toISOString()
        })
        .eq('profile_id', user.id);
      
      if (error) throw error;
      setGpsStatus('locked');
      setLastPing(new Date());
    } catch (e) {
      console.error("Uplink Error:", e);
      setGpsStatus('failed');
    }
  };

  const startTelemetryStream = () => {
    if (!navigator.geolocation) {
      setGpsStatus('failed');
      return;
    }

    setGpsStatus('searching');
    
    // One-time immediate fix
    navigator.geolocation.getCurrentPosition(
      (pos) => transmitPosition(pos.coords.latitude, pos.coords.longitude),
      () => setGpsStatus('failed'),
      { enableHighAccuracy: true }
    );

    // Continuous watch
    geoWatchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        transmitPosition(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        console.warn("GPS Access Denied:", err);
        setGpsStatus('failed');
      },
      { 
        enableHighAccuracy: true, 
        timeout: 20000, 
        maximumAge: 0 
      }
    );
  };

  const stopTelemetryStream = () => {
    if (geoWatchId.current !== null) {
      navigator.geolocation.clearWatch(geoWatchId.current);
      geoWatchId.current = null;
    }
    setGpsStatus('failed');
  };

  useEffect(() => {
    if (isAvailable && profile?.is_approved) {
      startTelemetryStream();
    } else {
      stopTelemetryStream();
    }
    return () => stopTelemetryStream();
  }, [isAvailable, profile?.is_approved]);
  // --- END: LIVE LOCATION UPLINK ---

  const fetchData = async () => {
    if (!user?.id || !profile) return;
    try {
      const { data: iData } = await (supabase.from('incidents') as any)
        .select('*')
        .eq('city', profile.city)
        .neq('status', 'resolved')
        .contains('assigned_volunteers', [user.id]);
      setMissions(iData || []);
    } catch (err) { console.error(err); } finally { setIsLoading(false); }
  };

  useEffect(() => { 
    if (profile && !loading) fetchData(); 
  }, [user?.id, profile, loading]);

  const toggleAvailability = async () => {
    if (loading || !user?.id) return;
    const nextVal = !isAvailable;
    setIsAvailable(nextVal);
    try {
      await (supabase.from('volunteers') as any).update({ availability: nextVal }).eq('profile_id', user.id);
      await (supabase.from('profiles') as any).update({ is_online: nextVal }).eq('id', user.id);
      await updateProfile({ is_online: nextVal });
    } catch (e) { console.error(e); }
  };

  if (loading || isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white">
      <RefreshCw className="animate-spin text-red-600 mb-4" size={32} />
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Syncing Strategic Link...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header />
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-12 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6 border-b border-slate-200 pb-10">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-1 bg-red-600"></div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#002147]">Field Unit Dashboard</span>
            </div>
            <h1 className="text-4xl font-black text-[#002147] tracking-tight uppercase">Responder: {profile?.full_name}</h1>
            
            {/* LIVE GPS HUD */}
            <div className="flex items-center gap-4 mt-4">
               <div className={cn(
                 "flex items-center gap-2 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest transition-all",
                 gpsStatus === 'locked' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm' :
                 gpsStatus === 'searching' ? 'bg-amber-50 text-amber-600 border border-amber-100 animate-pulse' :
                 'bg-red-50 text-red-600 border border-red-100'
               )}>
                  <Satellite size={10} className={cn(gpsStatus === 'searching' && "animate-spin")} />
                  {gpsStatus === 'locked' ? 'Telemetry: Active Link' : gpsStatus === 'searching' ? 'GPS: Searching Signal' : 'GPS: Disconnected'}
               </div>
               {lastPing && (
                 <div className="flex items-center gap-2 text-[8px] font-black text-slate-400 uppercase">
                    <Clock size={10} /> Last Pulse: {lastPing.toLocaleTimeString()}
                 </div>
               )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button onClick={toggleAvailability} className={cn("px-10 py-5 font-black uppercase tracking-widest text-[11px] rounded-xl border-b-4 shadow-lg transition-all", isAvailable ? 'bg-[#002147] text-white border-yellow-500' : 'bg-slate-200 text-slate-500 border-slate-300')}>
              {isAvailable ? 'Status: Online' : 'Status: Stealth'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <h2 className="text-xl font-black text-[#002147] uppercase tracking-widest flex items-center gap-3"><Navigation size={20} className="text-red-600" /> Current Missions</h2>
            {missions.length > 0 ? (
              missions.map((mission) => (
                <div key={mission.id} className="bg-white p-8 border border-slate-200 shadow-sm rounded-[2.5rem] relative overflow-hidden group">
                  <div className={cn("absolute left-0 top-0 bottom-0 w-2", getSeverityColor(mission.severity).split(' ')[0])}></div>
                  <div className="flex flex-col md:flex-row justify-between items-start gap-8">
                    <div>
                       <span className={cn("px-4 py-1.5 rounded text-[10px] font-black uppercase", getSeverityColor(mission.severity))}>{mission.severity}</span>
                       <h3 className="text-3xl font-black text-[#002147] mt-4 uppercase leading-none">{mission.title}</h3>
                       <p className="text-slate-600 mt-4 italic">"{mission.description}"</p>
                    </div>
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${mission.latitude},${mission.longitude}`} target="_blank" className="px-10 py-5 bg-[#002147] text-white text-[11px] font-black uppercase rounded-xl flex items-center gap-2 border-b-4 border-yellow-500 shadow-xl">
                       <Navigation size={14} /> Open GPS
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white p-24 text-center border-2 border-dashed border-slate-200 rounded-[3rem]">
                <CheckCircle className="text-slate-200 mx-auto mb-4" size={48} />
                <h3 className="text-2xl font-black text-[#002147] uppercase">No Active Missions</h3>
              </div>
            )}
          </div>

          <aside className="space-y-12">
            <div className="bg-[#002147] p-10 rounded-[3rem] text-white border-b-8 border-yellow-500 text-center relative overflow-hidden">
               <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12"><Signal size={140} fill="white" /></div>
               <Target size={48} className="text-yellow-500 mx-auto mb-6" />
               <p className="text-7xl font-black mb-2">{missions.length}</p>
               <p className="text-[10px] font-black uppercase tracking-widest text-white/50">Active Mission Nodes</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default VolunteerDashboard;