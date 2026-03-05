/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { 
  Shield, 
  Phone, 
  MapPin, 
  MessageSquare, 
  Mic, 
  SignalLow, 
  Plus, 
  Star, 
  ChevronLeft, 
  Send, 
  AlertCircle,
  Home,
  User,
  Settings,
  Navigation,
  Loader2,
  Volume2,
  Vibrate,
  Globe,
  Info,
  ChevronRight,
  Bell,
  Video,
  Camera,
  Activity,
  Wifi,
  Clock,
  Zap,
  Battery,
  Radar,
  Timer,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---

type Screen = 'HOME' | 'SOS_SUCCESS' | 'CONTACTS' | 'SAFE_PLACES' | 'AI_ASSISTANT' | 'SETTINGS' | 'FAKE_CALL' | 'CALLING' | 'ALERT_SUCCESS' | 'SAFETY_CENTER';

type Language = 'English' | 'Hindi' | 'Kannada';

interface AppSettings {
  language: Language;
  alertSound: boolean;
  vibration: boolean;
  voiceProtection: boolean;
  locationSharing: boolean;
  lowNetworkSMS: boolean;
}

interface Contact {
  id: string;
  name: string;
  phone: string;
  isPrimary: boolean;
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  isEmergency?: boolean;
}

interface SafePlace {
  name: string;
  address: string;
  type: 'Police' | 'Hospital' | 'Pharmacy' | 'Safety Zone';
  distance?: string;
  uri?: string;
}

interface UserLocation {
  latitude: number;
  longitude: number;
}

// --- Mock Data ---

const INITIAL_CONTACTS: Contact[] = [
  { id: '1', name: 'Mom', phone: '+91 98765 43210', isPrimary: true },
  { id: '2', name: 'Aman (Brother)', phone: '+91 87654 32109', isPrimary: false },
  { id: '3', name: 'Priya (Friend)', phone: '+91 76543 21098', isPrimary: false },
];

const INITIAL_MESSAGES: Message[] = [
  { id: '1', text: "Hello! I'm your NariShield AI Assistant. How can I help you stay safe today?", sender: 'ai', timestamp: new Date() },
];

const TRANSLATIONS = {
  English: {
    tagline: "Turning Panic into Protection",
    sos: "SOS",
    tapEmergency: "Tap in Emergency",
    lowNetwork: "Low Network Mode Active — SMS alerts enabled",
    voiceActive: "AI Voice Protection Active",
    listening: "Listening for distress keywords",
    trustedContacts: "Trusted Contacts",
    safePlaces: "Nearby Safe Places",
    aiAssistant: "AI Safety Assistant",
    fakeCall: "Fake Call Escape",
    evidenceSecured: "Audio evidence secured and shared with trusted contacts.",
    worksLowNetwork: "Works even in low network conditions",
    settings: "Settings",
    language: "Language Selection",
    alertSound: "Alert Sound",
    vibration: "Vibration Mode",
    voiceProtection: "Voice Protection Mode",
    locationSharing: "Location Sharing",
    lowNetworkSMS: "Low Network SMS Mode",
    manageContacts: "Manage Trusted Contacts",
    testSOS: "Test Emergency Alert",
    about: "About NariShield",
    version: "Version: 1.0 Prototype",
    hackathon: "Developed by Team THINK4GOOD using AI",
    aboutText: "NariShield is an AI-powered women safety companion designed to provide quick emergency assistance and protection."
  },
  Hindi: {
    tagline: "घबराहट को सुरक्षा में बदलना",
    sos: "एसओएस",
    tapEmergency: "आपातकाल में टैप करें",
    lowNetwork: "लो नेटवर्क मोड सक्रिय - एसएमएस अलर्ट सक्षम",
    voiceActive: "एआई वॉयस प्रोटेक्शन सक्रिय",
    listening: "संकट के शब्दों को सुन रहा है",
    trustedContacts: "विश्वस्त संपर्क",
    safePlaces: "आस-पास के सुरक्षित स्थान",
    aiAssistant: "एआई सुरक्षा सहायक",
    fakeCall: "फेक कॉल एस्केप",
    evidenceSecured: "ऑडियो साक्ष्य सुरक्षित और संपर्कों के साथ साझा किया गया।",
    worksLowNetwork: "कम नेटवर्क में भी काम करता है",
    settings: "सेटिंग्स",
    language: "भाषा चयन",
    alertSound: "अलर्ट ध्वनि",
    vibration: "कंपन मोड",
    voiceProtection: "वॉयस प्रोटेक्शन मोड",
    locationSharing: "स्थान साझा करना",
    lowNetworkSMS: "लो नेटवर्क एसएमएस मोड",
    manageContacts: "विश्वस्त संपर्कों को प्रबंधित करें",
    testSOS: "परीक्षण आपातकालीन अलर्ट",
    about: "नारीशील्ड के बारे में",
    version: "संस्करण: 1.0 प्रोटोटाइप",
    hackathon: "Developed by Team THINK4GOOD using AI",
    aboutText: "नारीशील्ड एक एआई-संचालित महिला सुरक्षा साथी है जिसे त्वरित आपातकालीन सहायता और सुरक्षा प्रदान करने के लिए डिज़ाइन किया गया है।"
  },
  Kannada: {
    tagline: "ಪ್ಯಾನಿಕ್ ಅನ್ನು ರಕ್ಷಣೆಯಾಗಿ ಬದಲಾಯಿಸುವುದು",
    sos: "SOS",
    tapEmergency: "ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಟ್ಯಾಪ್ ಮಾಡಿ",
    lowNetwork: "ಕಡಿಮೆ ನೆಟ್‌ವರ್ಕ್ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ - SMS ಎಚ್ಚರಿಕೆಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ",
    voiceActive: "AI ಧ್ವನಿ ರಕ್ಷಣೆ ಸಕ್ರಿಯವಾಗಿದೆ",
    listening: "ತೊಂದರೆಯ ಕೀವರ್ಡ್‌ಗಳಿಗಾಗಿ ಆಲಿಸಲಾಗುತ್ತಿದೆ",
    trustedContacts: "ವಿಶ್ವಾಸಾರ್ಹ ಸಂಪರ್ಕಗಳು",
    safePlaces: "ಹತ್ತಿರದ ಸುರಕ್ಷಿತ ಸ್ಥಳಗಳು",
    aiAssistant: "AI ಸುರಕ್ಷತಾ ಸಹಾಯಕ",
    fakeCall: "ಫೇಕ್ ಕಾಲ್ ಎಸ್ಕೇಪ್",
    evidenceSecured: "ಆಡಿಯೋ ಪುರಾವೆ ಸುರಕ್ಷಿತವಾಗಿದೆ ಮತ್ತು ಸಂಪರ್ಕಗಳೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಲಾಗಿದೆ.",
    worksLowNetwork: "ಕಡಿಮೆ ನೆಟ್‌ವರ್ಕ್ ಪರಿಸ್ಥಿತಿಗಳಲ್ಲಿಯೂ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    language: "ಭಾಷೆ ಆಯ್ಕೆ",
    alertSound: "ಎಚ್ಚರಿಕೆ ಧ್ವನಿ",
    vibration: "ಕಂಪನ ಮೋಡ್",
    voiceProtection: "ಧ್ವನಿ ರಕ್ಷಣೆ ಮೋಡ್",
    locationSharing: "ಸ್ಥಳ ಹಂಚಿಕೆ",
    lowNetworkSMS: "ಕಡಿಮೆ ನೆಟ್‌ವರ್ಕ್ SMS ಮೋಡ್",
    manageContacts: "ವಿಶ್ವಾಸಾರ್ಹ ಸಂಪರ್ಕಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
    testSOS: "ತುರ್ತು ಎಚ್ಚರಿಕೆಯನ್ನು ಪರೀಕ್ಷಿಸಿ",
    about: "ನಾರಿಶೀಲ್ಡ್ ಬಗ್ಗೆ",
    version: "ಆವೃತ್ತಿ: 1.0 ಪ್ರೊಟೊಟೈಪ್",
    hackathon: "Developed by Team THINK4GOOD using AI",
    aboutText: "ನಾರಿಶೀಲ್ಡ್ ಎನ್ನುವುದು AI-ಚಾಲಿತ ಮಹಿಳಾ ಸುರಕ್ಷತಾ ಸಂಗಾತಿಯಾಗಿದ್ದು, ತ್ವರಿತ ತುರ್ತು ಸಹಾಯ ಮತ್ತು ರಕ್ಷಣೆಯನ್ನು ಒದಗಿಸಲು ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ."
  }
};

// --- Components ---

const Header = ({ title, onBack, showLogo = false, align = 'center' }: { title?: string, onBack?: () => void, showLogo?: boolean, align?: 'center' | 'left' }) => (
  <div className={cn(
    "px-6 pt-12 pb-4 flex items-center sticky top-0 bg-slate-50/80 backdrop-blur-md z-10",
    align === 'center' ? "justify-between" : "justify-start gap-3"
  )}>
    {onBack && (
      <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-slate-200 transition-colors">
        <ChevronLeft className="w-6 h-6 text-slate-700" />
      </button>
    )}
    
    <div className={cn("flex items-center", align === 'center' ? "flex-col flex-1" : "flex-row gap-2")}>
      {showLogo && (
        <div className={cn(
          "bg-brand-pink rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-pink/20",
          align === 'center' ? "w-12 h-12 mb-1" : "w-10 h-10"
        )}>
          <Shield className={cn(align === 'center' ? "w-7 h-7" : "w-6 h-6")} />
        </div>
      )}
      <h1 className={cn(
        "font-black text-slate-900 tracking-tight", 
        showLogo && align === 'center' ? "text-xl" : "text-lg"
      )}>
        {title || "NariShield"}
      </h1>
    </div>
    
    {align === 'center' && <div className="w-10" />}
  </div>
);

const SOSButton = ({ onClick, t }: { onClick: () => void, t: any }) => (
  <div className="relative flex items-center justify-center py-12 overflow-hidden">
    {/* Animated Rings */}
    <motion.div 
      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
      transition={{ duration: 2, repeat: Infinity }}
      className="absolute w-64 h-64 rounded-full bg-brand-pink/20"
    />
    <motion.div 
      animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0, 0.3] }}
      transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
      className="absolute w-48 h-48 rounded-full bg-brand-purple/20"
    />
    
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className="relative w-40 h-40 rounded-full sos-gradient shadow-2xl flex flex-col items-center justify-center text-white border-4 border-white/30"
    >
      <span className="text-4xl font-black tracking-widest">{t.sos}</span>
      <span className="text-[10px] font-medium uppercase mt-1 opacity-90">{t.tapEmergency}</span>
    </motion.button>
  </div>
);

const FeatureButton = ({ icon: Icon, label, onClick, colorClass }: { icon: any, label: string, onClick: () => void, colorClass: string }) => (
  <motion.button
    whileHover={{ y: -2 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={cn(
      "flex flex-col items-center justify-center p-4 rounded-2xl shadow-sm border border-slate-100 transition-all",
      colorClass
    )}
  >
    <div className="p-3 rounded-xl bg-white shadow-sm mb-2">
      <Icon className="w-6 h-6" />
    </div>
    <span className="text-xs font-semibold text-slate-700 text-center leading-tight">{label}</span>
  </motion.button>
);

const Toggle = ({ enabled, onChange }: { enabled: boolean, onChange: (val: boolean) => void }) => (
  <button 
    onClick={() => onChange(!enabled)}
    className={cn(
      "w-12 h-6 rounded-full relative transition-colors duration-200 ease-in-out focus:outline-none",
      enabled ? "bg-brand-purple" : "bg-slate-200"
    )}
  >
    <motion.div 
      animate={{ x: enabled ? 24 : 4 }}
      className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
    />
  </button>
);

const SafetyScoreCard = ({ score, factors, compact = false, onAction }: { 
  score: number, 
  factors: { label: string, value: string, icon: any, status: 'good' | 'neutral' | 'bad' }[], 
  compact?: boolean,
  onAction?: (action: string) => void
}) => {
  const getStatus = (s: number) => {
    if (s >= 80) return { label: 'Safe', color: 'text-emerald-500', bg: 'bg-emerald-500', border: 'border-emerald-100' };
    if (s >= 50) return { label: 'Moderate Risk', color: 'text-amber-500', bg: 'bg-amber-500', border: 'border-amber-100' };
    return { label: 'High Risk', color: 'text-red-500', bg: 'bg-red-500', border: 'border-red-100' };
  };

  const status = getStatus(score);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 relative overflow-hidden",
        compact ? "mb-4" : "mb-6"
      )}
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-1">AI Safety Score</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Real-time protection active</p>
        </div>
        <div className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest", status.bg, "text-white")}>
          {status.label}
        </div>
      </div>

      <div className="flex items-center gap-8 mb-8">
        <div className="relative w-24 h-24 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90">
            <circle 
              cx="48" cy="48" r="40" 
              fill="none" stroke="currentColor" strokeWidth="8" 
              className="text-slate-100"
            />
            <motion.circle 
              cx="48" cy="48" r="40" 
              fill="none" stroke="currentColor" strokeWidth="8" 
              strokeDasharray="251.2"
              initial={{ strokeDashoffset: 251.2 }}
              animate={{ strokeDashoffset: 251.2 - (251.2 * score) / 100 }}
              className={status.color}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-black text-slate-900 leading-none">{score}</span>
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">/ 100</span>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-2 gap-y-4 gap-x-2">
          {factors.map((f, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center",
                f.status === 'good' ? "bg-emerald-50 text-emerald-500" : 
                f.status === 'bad' ? "bg-red-50 text-red-500" : "bg-slate-50 text-slate-400"
              )}>
                <f.icon className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">{f.label}</span>
                <span className="text-[10px] font-bold text-slate-700 leading-none">{f.value}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {!compact && (
        <div className="pt-4 border-t border-slate-50">
          <p className="text-[10px] text-slate-500 font-medium italic mb-4">
            “Based on your location, time, and activity”
          </p>
          {score < 60 && (
            <div className="space-y-3">
              <div className="p-3 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3">
                <AlertCircle className="w-4 h-4 text-red-500" />
                <p className="text-[10px] font-bold text-red-700">Your safety level is decreasing. Stay alert.</p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => onAction?.('location')}
                  className="py-2 bg-white border border-slate-100 rounded-xl text-[8px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50"
                >
                  Share Location
                </button>
                <button 
                  onClick={() => onAction?.('fakecall')}
                  className="py-2 bg-white border border-slate-100 rounded-xl text-[8px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50"
                >
                  Fake Call
                </button>
                <button 
                  onClick={() => onAction?.('safeplaces')}
                  className="py-2 bg-white border border-slate-100 rounded-xl text-[8px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50"
                >
                  Safe Places
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

const BottomNav = ({ current, onChange }: { current: Screen, onChange: (s: Screen) => void }) => {
  const tabs = [
    { id: 'HOME' as Screen, icon: Home, label: 'Home' },
    { id: 'SAFETY_CENTER' as Screen, icon: Shield, label: 'Safety' },
    { id: 'SAFE_PLACES' as Screen, icon: MapPin, label: 'Places' },
    { id: 'AI_ASSISTANT' as Screen, icon: MessageSquare, label: 'AI' },
    { id: 'SETTINGS' as Screen, icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 px-4 py-3 flex items-center justify-between z-50">
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className="flex flex-col items-center gap-1 flex-1"
        >
          <div className={cn(
            "p-2 rounded-xl transition-all",
            current === tab.id ? "bg-brand-pink text-white shadow-lg shadow-brand-pink/20" : "text-slate-400 hover:bg-slate-50"
          )}>
            <tab.icon className="w-5 h-5" />
          </div>
          <span className={cn(
            "text-[8px] font-black uppercase tracking-widest",
            current === tab.id ? "text-brand-pink" : "text-slate-400"
          )}>{tab.label}</span>
        </button>
      ))}
    </div>
  );
};

const ContactCard: React.FC<{ 
  contact: Contact; 
  onCall: (c: Contact) => void;
  onShareLocation: (c: Contact) => void;
  onStartVideo: () => void;
  onStopVideo: () => void;
  onStartAudio: () => void;
  onStopAudio: () => void;
}> = ({ 
  contact, 
  onCall, 
  onShareLocation, 
  onStartVideo, 
  onStopVideo, 
  onStartAudio, 
  onStopAudio 
}) => {
  const [isLocalRecordingVideo, setIsLocalRecordingVideo] = useState(false);
  const [isLocalRecordingAudio, setIsLocalRecordingAudio] = useState(false);
  const [isLocalSharingLocation, setIsLocalSharingLocation] = useState(false);

  const handleLocation = () => {
    setIsLocalSharingLocation(true);
    onShareLocation(contact);
    // Simulate loading time
    setTimeout(() => setIsLocalSharingLocation(false), 2000);
  };

  const toggleVideo = () => {
    if (isLocalRecordingVideo) {
      setIsLocalRecordingVideo(false);
      onStopVideo();
    } else {
      setIsLocalRecordingVideo(true);
      onStartVideo();
    }
  };

  const toggleAudio = () => {
    if (isLocalRecordingAudio) {
      setIsLocalRecordingAudio(false);
      onStopAudio();
    } else {
      setIsLocalRecordingAudio(true);
      onStartAudio();
    }
  };

  return (
    <motion.div 
      whileTap={{ scale: 0.98 }}
      className="bg-white p-5 rounded-[32px] shadow-sm border border-slate-100"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-light-pink flex items-center justify-center text-brand-pink">
            <User className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-black text-slate-900 text-lg">{contact.name}</h3>
              {contact.isPrimary && <Star className="w-4 h-4 fill-amber-400 text-amber-400" />}
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{contact.phone}</p>
          </div>
        </div>
        <button 
          onClick={() => onCall(contact)}
          className="p-3 bg-slate-50 rounded-full text-slate-400 hover:text-brand-pink transition-colors active:scale-95"
        >
          <Phone className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-50">
        <button 
          onClick={handleLocation}
          disabled={isLocalSharingLocation}
          className={cn(
            "flex flex-col items-center gap-2 p-3 rounded-2xl transition-colors group disabled:opacity-50",
            isLocalSharingLocation ? "bg-emerald-50 shadow-inner" : "bg-slate-50 hover:bg-brand-light-pink"
          )}
        >
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center shadow-sm transition-all",
            isLocalSharingLocation ? "bg-emerald-500 text-white" : "bg-white group-hover:bg-brand-pink group-hover:text-white"
          )}>
            {isLocalSharingLocation ? <Loader2 className="w-5 h-5 animate-spin" /> : <MapPin className="w-5 h-5" />}
          </div>
          <span className={cn(
            "text-[8px] font-black uppercase tracking-widest",
            isLocalSharingLocation ? "text-emerald-600" : "text-slate-400 group-hover:text-brand-pink"
          )}>Location</span>
        </button>
        <button 
          onClick={toggleVideo}
          className={cn(
            "flex flex-col items-center gap-2 p-3 rounded-2xl transition-colors group",
            isLocalRecordingVideo ? "bg-red-50 shadow-inner" : "bg-slate-50 hover:bg-brand-light-pink"
          )}
        >
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center shadow-sm transition-all",
            isLocalRecordingVideo ? "bg-red-500 text-white animate-pulse shadow-red-200 shadow-lg" : "bg-white group-hover:bg-brand-pink group-hover:text-white"
          )}>
            <Video className="w-5 h-5" />
          </div>
          <span className={cn(
            "text-[8px] font-black uppercase tracking-widest",
            isLocalRecordingVideo ? "text-red-500" : "text-slate-400 group-hover:text-brand-pink"
          )}>{isLocalRecordingVideo ? "Stop" : "Video"}</span>
        </button>
        <button 
          onClick={toggleAudio}
          className={cn(
            "flex flex-col items-center gap-2 p-3 rounded-2xl transition-colors group",
            isLocalRecordingAudio ? "bg-brand-purple/10 shadow-inner" : "bg-slate-50 hover:bg-brand-light-pink"
          )}
        >
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center shadow-sm transition-all",
            isLocalRecordingAudio ? "bg-brand-purple text-white animate-pulse shadow-brand-purple/20 shadow-lg" : "bg-white group-hover:bg-brand-pink group-hover:text-white"
          )}>
            <Mic className="w-5 h-5" />
          </div>
          <span className={cn(
            "text-[8px] font-black uppercase tracking-widest",
            isLocalRecordingAudio ? "text-brand-purple" : "text-slate-400 group-hover:text-brand-pink"
          )}>{isLocalRecordingAudio ? "Stop" : "Audio"}</span>
        </button>
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('HOME');
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [showNotification, setShowNotification] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [safePlaces, setSafePlaces] = useState<SafePlace[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<SafePlace | null>(null);
  const [activeFilter, setActiveFilter] = useState<'All' | 'Police' | 'Hospital' | 'Pharmacy'>('All');
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [distressDetected, setDistressDetected] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isVideoRecording, setIsVideoRecording] = useState(false);
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [fakeCaller, setFakeCaller] = useState('Mom');
  const [activeCallContact, setActiveCallContact] = useState<Contact | null>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingTimer, setRecordingTimer] = useState(0);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [callTimer, setCallTimer] = useState(0);
  const [isFakeCallAccepted, setIsFakeCallAccepted] = useState(false);
  const [fakeCallTimer, setFakeCallTimer] = useState(0);
  const [previousScreen, setPreviousScreen] = useState<Screen>('HOME');
  const [safetyScore, setSafetyScore] = useState(85);
  const [safetyFactors, setSafetyFactors] = useState<{ label: string, value: string, icon: any, status: 'good' | 'neutral' | 'bad' }[]>([
    { label: 'Network', value: 'Strong', icon: Wifi, status: 'good' as const },
    { label: 'Location', value: 'Verified', icon: MapPin, status: 'good' as const },
    { label: 'Time', value: 'Daytime', icon: Clock, status: 'neutral' as const },
    { label: 'Motion', value: 'Stationary', icon: Activity, status: 'good' as const },
  ]);
  const [journeyMode, setJourneyMode] = useState({
    active: false,
    destination: '',
    timeLeft: 0,
    totalTime: 15,
  });
  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('nariShieldSettings');
    if (saved) return JSON.parse(saved);
    return {
      language: 'English',
      alertSound: true,
      vibration: true,
      voiceProtection: true,
      locationSharing: true,
      lowNetworkSMS: true
    };
  });
  const chatEndRef = useRef<HTMLDivElement>(null);

  const t = TRANSLATIONS[appSettings.language];

  useEffect(() => {
    localStorage.setItem('nariShieldSettings', JSON.stringify(appSettings));
  }, [appSettings]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isCountdownActive && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (isCountdownActive && countdown === 0) {
      handleSOS();
      setIsCountdownActive(false);
      setDistressDetected(false);
    }
    return () => clearInterval(timer);
  }, [isCountdownActive, countdown]);

  const triggerVoiceDistress = () => {
    if (!appSettings.voiceProtection) return;
    setDistressDetected(true);
    setIsCountdownActive(true);
    setCountdown(5);
  };

  const cancelDistress = () => {
    setIsCountdownActive(false);
    setDistressDetected(false);
    setCountdown(5);
  };

  const handleAddContact = () => {
    if (!newContactName || !newContactPhone) return;
    const newContact: Contact = {
      id: Date.now().toString(),
      name: newContactName,
      phone: newContactPhone,
      isPrimary: false
    };
    setContacts([...contacts, newContact]);
    setNewContactName('');
    setNewContactPhone('');
    setShowAddContactModal(false);
    alert("Contact added successfully");
  };

  const handleShareLocation = (contact: Contact) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const mapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
          alert(`📍 Location shared with ${contact.name}!\nLink: ${mapsLink}\n(Simulating SMS/WhatsApp send)`);
        },
        (error) => {
          alert("Unable to fetch location. Please enable GPS.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const startVideoRecording = () => {
    setIsRecordingVideo(true);
    setRecordingTimer(0);
    alert("📹 Video recording started. Evidence is being secured.");
  };

  const stopVideoRecording = () => {
    setIsRecordingVideo(false);
    alert("✅ Video recording saved as emergency evidence.");
  };

  const startAudioRecording = () => {
    setIsRecordingAudio(true);
    setRecordingTimer(0);
    alert("🎙️ Audio recording started. Listening for evidence.");
  };

  const stopAudioRecording = () => {
    setIsRecordingAudio(false);
    alert("✅ Audio recording saved successfully.");
  };

  const handleCallContact = (contact: Contact) => {
    setActiveCallContact(contact);
    setCurrentScreen('CALLING');
    setCallTimer(0);
  };

  const endCall = () => {
    setActiveCallContact(null);
    setCurrentScreen('CONTACTS');
  };

  const sendAllEvidenceToAll = () => {
    setIsLoadingPlaces(true); // Reusing loading state for simplicity
    
    const finalizeAlert = () => {
      setIsLoadingPlaces(false);
      setCurrentScreen('ALERT_SUCCESS');
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ latitude, longitude });
          finalizeAlert();
        },
        () => {
          finalizeAlert();
        }
      );
    } else {
      finalizeAlert();
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecordingVideo || isRecordingAudio) {
      interval = setInterval(() => {
        setRecordingTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecordingVideo, isRecordingAudio]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (currentScreen === 'CALLING') {
      interval = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [currentScreen]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isFakeCallAccepted) {
      interval = setInterval(() => {
        setFakeCallTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isFakeCallAccepted]);

  useEffect(() => {
    let audio: HTMLAudioElement | null = null;
    if (currentScreen === 'FAKE_CALL' && !isFakeCallAccepted) {
      audio = new Audio('https://assets.mixkit.co/active_storage/sfx/1359/1359-preview.mp3');
      audio.loop = true;
      audio.play().catch(() => {});
    }
    return () => {
      if (audio) {
        audio.pause();
        audio = null;
      }
    };
  }, [currentScreen, isFakeCallAccepted]);

  useEffect(() => {
    let audio: HTMLAudioElement | null = null;
    if (currentScreen === 'FAKE_CALL' && isFakeCallAccepted) {
      audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3');
      audio.loop = true;
      audio.play().catch(() => {});
    }
    return () => {
      if (audio) {
        audio.pause();
        audio = null;
      }
    };
  }, [currentScreen, isFakeCallAccepted]);

  const handleFakeCallTrigger = (caller: string = 'Mom') => {
    setPreviousScreen(currentScreen);
    setFakeCaller(caller);
    setIsFakeCallAccepted(false);
    setFakeCallTimer(0);
    setCurrentScreen('FAKE_CALL');
    if (navigator.vibrate) {
      // Continuous vibration pattern for incoming call
      navigator.vibrate([500, 500, 500, 500, 500, 500, 500, 500, 500, 500]);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Shake detection for Fake Call
  useEffect(() => {
    let lastUpdate = 0;
    let lastX = 0, lastY = 0, lastZ = 0;
    const SHAKE_THRESHOLD = 800;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration) return;

      const curTime = Date.now();
      if ((curTime - lastUpdate) > 100) {
        const diffTime = curTime - lastUpdate;
        lastUpdate = curTime;

        const { x, y, z } = acceleration;
        const speed = Math.abs(x! + y! + z! - lastX - lastY - lastZ) / diffTime * 10000;

        if (speed > SHAKE_THRESHOLD) {
          handleFakeCallTrigger('Mom');
        }

        lastX = x!;
        lastY = y!;
        lastZ = z!;
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, []);

  const QUICK_SUGGESTIONS = [
    "I feel unsafe",
    "Someone is following me",
    "I’m traveling alone at night",
    "Find safe places near me",
    "What should I do in emergency?"
  ];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Real-time location tracking
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
        setLocationError(null);
      },
      (error) => {
        console.error("Location error:", error);
        setLocationError("Please enable location access to find safe places.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Fetch nearby safe places using Gemini Google Maps tool
  // Safety Score Simulation
  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate score fluctuations
      setSafetyScore(prev => {
        const change = Math.floor(Math.random() * 5) - 2; // -2 to +2
        const newScore = Math.max(10, Math.min(100, prev + change));
        return newScore;
      });

      // Simulate factor changes
      setSafetyFactors(prev => {
        const newFactors = [...prev];
        const randomIdx = Math.floor(Math.random() * newFactors.length);
        const factor = newFactors[randomIdx];
        
        if (factor.label === 'Motion') {
          const motions = ['Stationary', 'Walking', 'Running', 'Sudden Stop'];
          const val = motions[Math.floor(Math.random() * motions.length)];
          factor.value = val;
          factor.status = (val === 'Running' ? 'bad' : val === 'Stationary' ? 'good' : 'neutral') as 'good' | 'neutral' | 'bad';
        } else if (factor.label === 'Network') {
          const networks = ['Strong', 'Moderate', 'Weak', 'Low'];
          const val = networks[Math.floor(Math.random() * networks.length)];
          factor.value = val;
          factor.status = ((val === 'Weak' || val === 'Low') ? 'bad' : val === 'Strong' ? 'good' : 'neutral') as 'good' | 'neutral' | 'bad';
        }
        return newFactors;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Journey Timer Logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (journeyMode.active && journeyMode.timeLeft > 0) {
      interval = setInterval(() => {
        setJourneyMode(prev => ({
          ...prev,
          timeLeft: prev.timeLeft - 1
        }));
      }, 1000);
    } else if (journeyMode.active && journeyMode.timeLeft === 0) {
      // Timer expired - trigger SOS
      handleSOS();
      setJourneyMode(prev => ({ ...prev, active: false }));
      alert("🚨 Safe Journey Timer expired! Emergency contacts have been notified with your live location.");
    }
    return () => clearInterval(interval);
  }, [journeyMode.active, journeyMode.timeLeft]);

  const startJourney = (minutes: number, destination: string) => {
    setJourneyMode({
      active: true,
      destination,
      totalTime: minutes,
      timeLeft: minutes * 60
    });
    alert(`🚶 Safe Journey Mode started for ${minutes} minutes. We'll monitor your progress.`);
  };

  const stopJourney = () => {
    setJourneyMode(prev => ({ ...prev, active: false }));
    alert("✅ Safe Journey Mode stopped. Glad you reached safely!");
  };

  const fetchNearbySafePlaces = async (location: UserLocation) => {
    if (isLoadingPlaces) return;
    setIsLoadingPlaces(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: "Find the nearest police stations, hospitals, pharmacies, and public safe zones for a women's safety app. Return a list of places with their name, address, and type (Police, Hospital, Pharmacy, or Safety Zone).",
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: location.latitude,
                longitude: location.longitude
              }
            }
          }
        },
      });

      // Extract places from grounding metadata
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        const places: SafePlace[] = chunks
          .filter((chunk: any) => chunk.maps)
          .map((chunk: any) => {
            const title = chunk.maps.title || "";
            let type: SafePlace['type'] = 'Safety Zone';
            if (title.toLowerCase().includes('police')) type = 'Police';
            else if (title.toLowerCase().includes('hospital') || title.toLowerCase().includes('clinic')) type = 'Hospital';
            else if (title.toLowerCase().includes('pharmacy') || title.toLowerCase().includes('chemist')) type = 'Pharmacy';
            
            return {
              name: title || "Safe Place",
              address: chunk.maps.uri ? "View on Maps" : "Address unavailable",
              type: type,
              uri: chunk.maps.uri
            };
          });
        
        if (places.length > 0) {
          setSafePlaces(places);
        } else {
          setSafePlaces([
            { name: "Local Police Station", address: "Nearby", type: "Police" },
            { name: "City Hospital", address: "Main Road", type: "Hospital" }
          ]);
        }
      } else {
        setSafePlaces([
          { name: "Local Police Station", address: "Nearby", type: "Police" },
          { name: "City Hospital", address: "Main Road", type: "Hospital" }
        ]);
      }
    } catch (error) {
      console.error("Error fetching safe places:", error);
      setSafePlaces([{ name: "Local Police Station", address: "Nearby", type: "Police" }]);
    } finally {
      setIsLoadingPlaces(false);
    }
  };

  useEffect(() => {
    if (userLocation && currentScreen === 'SAFE_PLACES' && safePlaces.length === 0) {
      fetchNearbySafePlaces(userLocation);
    }
  }, [userLocation, currentScreen]);

  const handleSOS = () => {
    setIsRecording(true);
    setIsVideoRecording(true);
    setCurrentScreen('SOS_SUCCESS');
    
    // Simulate recording for 10 seconds then "securing" it
    setTimeout(() => {
      setIsRecording(false);
      setIsVideoRecording(false);
      console.log("Audio and Video evidence secured and shared.");
    }, 10000);

    // In a real app, this would send the location to contacts
    console.log("SOS Alert Sent with location:", userLocation);
  };

  const handleSendMessage = async (textOverride?: string) => {
    const text = textOverride || inputText;
    if (!text.trim()) return;
    
    const newUserMsg: Message = {
      id: Date.now().toString(),
      text: text,
      sender: 'user',
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, newUserMsg]);
    if (!textOverride) setInputText('');

    const distressKeywords = ['help', 'unsafe', 'danger', 'emergency', 'scared', 'followed', 'following', 'save me', 'stop', 'leave me'];
    const isDistress = distressKeywords.some(kw => text.toLowerCase().includes(kw));

    if (isDistress) {
      setIsEmergencyMode(true);
    }

    // Use Gemini for response
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const systemInstruction = `You are NariShield AI, a high-speed emergency safety assistant.
      
      CRITICAL RULES:
      1. BREVITY: Keep responses extremely short. Use max 2-3 sentences.
      2. SCANNABILITY: Use **bold** for critical actions. Use bullet points for steps.
      3. ACTION-ORIENTED: Give immediate, practical advice (e.g., "Go to **Police Station**", "Call **100**").
      4. TONE: Calm, authoritative, and urgent when needed.
      
      CONTEXT:
      - Location: ${userLocation ? `${userLocation.latitude}, ${userLocation.longitude}` : 'Unknown'}.
      - Safe Places: ${safePlaces.map(p => p.name).join(', ') || 'None found yet'}.
      
      If the user is in danger, prioritize safety steps over conversation.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: text,
        config: {
          systemInstruction: systemInstruction,
        }
      });

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: response.text || "I'm here for you. Please stay calm and try to reach a safe, well-lit area.",
        sender: 'ai',
        timestamp: new Date(),
        isEmergency: isDistress
      };
      setMessages(prev => [...prev, aiResponse]);
    } catch (error) {
      console.error("AI Error:", error);
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: isDistress 
          ? "I understand you're feeling unsafe. Please stay calm. Try to find a public place with people around. I'm here to support you."
          : "I'm here to help you stay safe. What's on your mind?",
        sender: 'ai',
        timestamp: new Date(),
        isEmergency: isDistress
      };
      setMessages(prev => [...prev, aiResponse]);
    }
  };

  const openDirections = (place?: SafePlace) => {
    if (place?.uri) {
      window.open(place.uri, '_blank');
    } else if (userLocation) {
      const query = place ? encodeURIComponent(place.name) : "police station";
      window.open(`https://www.google.com/maps/search/${query}/@${userLocation.latitude},${userLocation.longitude},15z`, '_blank');
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'HOME':
        return (
          <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar no-scrollbar pb-24">
            <Header showLogo={true} align="left" />
            
            <div className="px-6 mb-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-3">
                <SignalLow className="w-5 h-5 text-amber-600" />
                <span className="text-xs font-medium text-amber-800">
                  {t.lowNetwork}
                </span>
              </div>
            </div>

            <SOSButton onClick={handleSOS} t={t} />

            <div className="px-6 mb-8">
              <div className="bg-brand-light-pink border border-brand-pink/20 rounded-2xl p-4 flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 animate-ping rounded-full bg-brand-pink/30" />
                  <div className="relative p-2 bg-brand-pink rounded-full text-white">
                    <Shield className="w-5 h-5" />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">AI Protection Active</h3>
                  <p className="text-[10px] text-slate-500 font-medium">Listening for danger signals & scream detection</p>
                </div>
              </div>
            </div>

            <div className="px-6 grid grid-cols-2 gap-4 mb-8">
              <FeatureButton 
                icon={Phone} 
                label={t.fakeCall} 
                onClick={() => handleFakeCallTrigger('Mom')}
                colorClass="bg-orange-50 text-orange-600"
              />
              <FeatureButton 
                icon={MessageSquare} 
                label={t.aiAssistant} 
                onClick={() => setCurrentScreen('AI_ASSISTANT')}
                colorClass="bg-purple-50 text-purple-600"
              />
            </div>

            <div className="px-6 grid grid-cols-2 gap-4 mb-8">
              <FeatureButton 
                icon={User} 
                label={t.trustedContacts} 
                onClick={() => setCurrentScreen('CONTACTS')}
                colorClass="bg-blue-50 text-blue-600"
              />
              <FeatureButton 
                icon={MapPin} 
                label={t.safePlaces} 
                onClick={() => setCurrentScreen('SAFE_PLACES')}
                colorClass="bg-emerald-50 text-emerald-600"
              />
            </div>

            <div className="px-6 mb-8">
              <button 
                onClick={() => handleFakeCallTrigger('Mom')}
                className="w-full py-4 bg-slate-100 border border-slate-200 rounded-2xl flex items-center justify-center gap-3 text-slate-500 hover:bg-slate-200 transition-colors active:scale-95"
              >
                <Vibrate className="w-5 h-5" />
                <span className="text-xs font-bold uppercase tracking-widest">Simulate Phone Shake</span>
              </button>
            </div>

            <div className="mt-auto pb-8 text-center">
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">
                {t.worksLowNetwork}
              </p>
            </div>
          </div>
        );

      case 'SAFETY_CENTER':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 overflow-y-auto custom-scrollbar no-scrollbar pb-24">
            <Header title="Safety Center" showLogo={true} align="left" />
            
            <div className="px-6 py-4">
              {/* Section 1: AI Safety Score */}
              <SafetyScoreCard score={safetyScore} factors={safetyFactors} />

              {/* Section 2: Safe Journey Mode */}
              <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 mb-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-brand-purple/10 text-brand-purple flex items-center justify-center">
                    <Navigation className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Safe Journey Mode</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Guardian Timer</p>
                  </div>
                </div>

                {!journeyMode.active ? (
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Destination (Optional)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Home, Office, College"
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 font-bold focus:outline-none focus:border-brand-purple transition-colors"
                        onChange={(e) => setJourneyMode(prev => ({ ...prev, destination: e.target.value }))}
                      />
                    </div>
                    
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Travel Time</label>
                      <div className="grid grid-cols-4 gap-2">
                        {[15, 30, 45, 60].map(mins => (
                          <button
                            key={mins}
                            onClick={() => setJourneyMode(prev => ({ ...prev, totalTime: mins }))}
                            className={cn(
                              "py-3 rounded-xl text-xs font-bold transition-all",
                              journeyMode.totalTime === mins ? "bg-brand-purple text-white shadow-lg shadow-brand-purple/20" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                            )}
                          >
                            {mins}m
                          </button>
                        ))}
                      </div>
                    </div>

                    <button 
                      onClick={() => startJourney(journeyMode.totalTime, journeyMode.destination)}
                      className="w-full py-5 bg-brand-purple text-white rounded-3xl font-black uppercase tracking-widest shadow-xl shadow-brand-purple/20 active:scale-95 transition-transform mt-2"
                    >
                      Start Safe Journey
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="relative w-32 h-32 mx-auto mb-6 flex items-center justify-center">
                      <motion.div 
                        animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.2, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute inset-0 rounded-full bg-brand-purple/10"
                      />
                      <div className="text-3xl font-black text-slate-900 font-mono">
                        {formatTime(journeyMode.timeLeft)}
                      </div>
                    </div>
                    <p className="text-sm font-bold text-slate-700 mb-1">Journey monitoring active</p>
                    <p className="text-xs text-slate-400 mb-8">Heading to: <span className="text-brand-purple font-black">{journeyMode.destination || "Destination"}</span></p>
                    
                    <button 
                      onClick={stopJourney}
                      className="w-full py-5 bg-slate-100 text-slate-600 rounded-3xl font-black uppercase tracking-widest active:scale-95 transition-transform"
                    >
                      I've Reached Safely
                    </button>
                  </div>
                )}
              </div>

              {/* Section 3: AI Safety Suggestions */}
              <div className="mb-6">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 ml-1">AI Safety Suggestions</h3>
                <div className="space-y-3">
                  {[
                    { text: "You are traveling late at night. Stay alert.", icon: Clock, color: "text-amber-500", bg: "bg-amber-50" },
                    { text: "Share your live location with contacts.", icon: MapPin, color: "text-blue-500", bg: "bg-blue-50" },
                    { text: "Nearby safe places available.", icon: Shield, color: "text-emerald-500", bg: "bg-emerald-50" }
                  ].map((s, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className={cn("p-4 rounded-2xl flex items-center gap-4 border border-slate-100", s.bg)}
                    >
                      <div className={cn("w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm", s.color)}>
                        <s.icon className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">{s.text}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'SOS_SUCCESS':
        return (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center bg-emerald-50">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center text-white mb-6 shadow-lg shadow-emerald-200"
            >
              <Shield className="w-12 h-12" />
            </motion.div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Emergency Alert Sent Successfully</h2>
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-emerald-100 mb-4 w-full">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">Location Shared</p>
              <p className="text-sm text-slate-700 font-mono">
                {userLocation ? `${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}` : "Detecting..."}
              </p>
            </div>

            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 mb-3 w-full flex items-center gap-3">
              <div className="p-2 bg-blue-500 rounded-full text-white animate-pulse">
                <Mic className="w-4 h-4" />
              </div>
              <p className="text-xs font-bold text-blue-700">{t.evidenceSecured}</p>
            </div>

            <div className="bg-purple-50 p-4 rounded-2xl border border-purple-100 mb-8 w-full flex items-center gap-3">
              <div className="p-2 bg-purple-500 rounded-full text-white animate-pulse">
                <Video className="w-4 h-4" />
              </div>
              <p className="text-xs font-bold text-purple-700">Emergency video recorded successfully</p>
            </div>

            <p className="text-slate-600 mb-12 leading-relaxed">
              Your live location, audio evidence, and environment video have been shared with your trusted contacts. Help is on the way.
            </p>
            <button
              onClick={() => setCurrentScreen('HOME')}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-xl hover:bg-slate-800 transition-colors"
            >
              Return to Home
            </button>
          </div>
        );

      case 'FAKE_CALL':
        const getCallerAvatar = () => {
          if (fakeCaller === 'Mom') return "https://picsum.photos/seed/mom/200";
          if (fakeCaller === 'Police') return "https://picsum.photos/seed/police/200";
          return "https://picsum.photos/seed/friend/200";
        };

        const getCallerDialogue = () => {
          if (fakeCaller === 'Mom') return "I'm just around the corner, see you in a bit!";
          if (fakeCaller === 'Police') return "Patrol unit 42 is nearby. Stay on the line.";
          return "Hey! I'm almost there, where exactly are you?";
        };

        return (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col bg-slate-900 text-white relative overflow-hidden"
          >
            <AnimatePresence mode="wait">
              {!isFakeCallAccepted ? (
                <motion.div 
                  key="incoming"
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex-1 flex flex-col"
                >
                  <div className="flex-1 flex flex-col items-center justify-center pt-20">
                    <motion.div 
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-36 h-36 rounded-full bg-slate-800 flex items-center justify-center mb-8 border-4 border-slate-700 shadow-[0_0_50px_rgba(255,105,180,0.2)] overflow-hidden"
                    >
                      <img 
                        src={getCallerAvatar()} 
                        alt={fakeCaller} 
                        className="w-full h-full object-cover opacity-80"
                        referrerPolicy="no-referrer"
                      />
                    </motion.div>
                    <h2 className="text-4xl font-black mb-2 tracking-tight">{fakeCaller}</h2>
                    <p className="text-brand-pink font-bold animate-pulse tracking-widest uppercase text-xs">Incoming Call...</p>
                  </div>

                  <div className="p-16 grid grid-cols-2 gap-20">
                    <div className="flex flex-col items-center gap-4">
                      <button 
                        onClick={() => {
                          setCurrentScreen(previousScreen);
                          if (navigator.vibrate) navigator.vibrate(0);
                        }}
                        className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40 active:scale-90 transition-transform"
                      >
                        <Phone className="w-8 h-8 rotate-[135deg] text-white" />
                      </button>
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Decline</span>
                    </div>
                    <div className="flex flex-col items-center gap-4">
                      <button 
                        onClick={() => {
                          setIsFakeCallAccepted(true);
                          if (navigator.vibrate) navigator.vibrate(0);
                        }}
                        className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/40 active:scale-90 transition-transform"
                      >
                        <Phone className="w-8 h-8 text-white" />
                      </button>
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Accept</span>
                    </div>
                  </div>

                  <div className="p-8 bg-slate-800/30 backdrop-blur-xl rounded-t-[40px] border-t border-white/5">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6 text-center">Identity Simulation</p>
                    <div className="grid grid-cols-3 gap-3">
                      {['Mom', 'Friend', 'Police'].map(name => (
                        <button
                          key={name}
                          onClick={() => setFakeCaller(name)}
                          className={cn(
                            "py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                            fakeCaller === name ? "bg-white text-slate-900" : "bg-white/5 text-slate-400 border border-white/5"
                          )}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="ongoing"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex-1 flex flex-col"
                >
                  <div className="flex-1 flex flex-col items-center justify-center pt-20">
                    <div className="w-36 h-36 rounded-full bg-slate-800 flex items-center justify-center mb-8 border-4 border-slate-700 overflow-hidden shadow-2xl">
                      <img 
                        src={getCallerAvatar()} 
                        alt={fakeCaller} 
                        className="w-full h-full object-cover opacity-80"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <h2 className="text-4xl font-black mb-2 tracking-tight">{fakeCaller}</h2>
                    <p className="text-slate-400 font-mono tracking-widest text-lg">{formatTime(fakeCallTimer)}</p>
                    
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-12 px-8 py-4 bg-white/5 rounded-3xl border border-white/5 flex items-center gap-4 max-w-[85%]"
                    >
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      <p className="text-xs text-slate-300 font-medium italic">"{getCallerDialogue()}"</p>
                    </motion.div>
                  </div>

                  <div className="p-12 flex flex-col items-center gap-8">
                    <div className="grid grid-cols-3 gap-8 mb-4">
                      {[
                        { icon: Mic, label: "Mute" },
                        { icon: SignalLow, label: "Keypad" },
                        { icon: Volume2, label: "Speaker" },
                        { icon: Plus, label: "Add Call" },
                        { icon: Video, label: "FaceTime" },
                        { icon: User, label: "Contacts" }
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-2">
                          <button className="w-16 h-16 rounded-full bg-white/10 border border-white/5 flex items-center justify-center text-white active:scale-90 transition-transform hover:bg-white/20">
                            <item.icon className="w-6 h-6" />
                          </button>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{item.label}</span>
                        </div>
                      ))}
                    </div>
                    
                    <button 
                      onClick={() => {
                        setCurrentScreen(previousScreen);
                        setIsFakeCallAccepted(false);
                      }}
                      className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40 active:scale-90 transition-transform"
                    >
                      <Phone className="w-8 h-8 rotate-[135deg] text-white" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      case 'CALLING':
        return (
          <div className="flex-1 flex flex-col bg-slate-900 text-white relative">
            <div className="flex-1 flex flex-col items-center justify-center pt-20">
              <div className="w-32 h-32 rounded-full bg-slate-800 flex items-center justify-center mb-6 border-4 border-slate-700 overflow-hidden">
                <User className="w-16 h-16 text-slate-400" />
              </div>
              <h2 className="text-3xl font-black mb-2">{activeCallContact?.name || "Contact"}</h2>
              <p className="text-slate-400 font-mono tracking-widest">{formatTime(callTimer)}</p>
              <p className="text-brand-pink text-xs font-black uppercase tracking-[0.3em] mt-4 animate-pulse">Emergency Call Active</p>
            </div>

            <div className="p-12 flex flex-col items-center gap-12">
              <div className="grid grid-cols-3 gap-8">
                <button className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-white active:scale-90 transition-transform">
                  <Mic className="w-6 h-6" />
                </button>
                <button className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-white active:scale-90 transition-transform">
                  <Volume2 className="w-6 h-6" />
                </button>
                <button className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-white active:scale-90 transition-transform">
                  <MessageSquare className="w-6 h-6" />
                </button>
              </div>
              
              <button 
                onClick={endCall}
                className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40 active:scale-90 transition-transform"
              >
                <Phone className="w-8 h-8 rotate-[135deg]" />
              </button>
            </div>
          </div>
        );

      case 'ALERT_SUCCESS':
        return (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center bg-white">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 12 }}
              className="w-32 h-32 bg-emerald-500 rounded-[40px] flex items-center justify-center text-white mb-8 shadow-2xl shadow-emerald-100"
            >
              <Shield className="w-16 h-16" />
            </motion.div>
            
            <h2 className="text-3xl font-black text-slate-900 mb-4 leading-tight">Alert Sent Successfully</h2>
            <p className="text-slate-500 font-medium mb-12 leading-relaxed">
              Your live location, emergency video, and audio evidence have been shared with all trusted contacts.
            </p>

            <div className="space-y-4 w-full mb-12">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-3xl border border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live Location</p>
                  <p className="text-xs font-bold text-slate-700">
                    {userLocation 
                      ? `${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}` 
                      : "Google Maps Link Attached"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-3xl border border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Video Evidence</p>
                  <p className="text-xs font-bold text-slate-700">15s Clip Uploaded</p>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-3xl border border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Audio Proof</p>
                  <p className="text-xs font-bold text-slate-700">Voice Recording Secured</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setCurrentScreen('HOME')}
              className="w-full py-5 bg-slate-900 text-white rounded-[24px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-transform"
            >
              Back to Home
            </button>
          </div>
        );

      case 'CONTACTS':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 relative">
            <Header title={t.trustedContacts} onBack={() => setCurrentScreen('HOME')} />
            <div className="px-6 py-6 flex-1 overflow-y-auto custom-scrollbar">
              <div className="space-y-6">
                {contacts.map(contact => (
                  <ContactCard 
                    key={contact.id}
                    contact={contact}
                    onCall={handleCallContact}
                    onShareLocation={handleShareLocation}
                    onStartVideo={startVideoRecording}
                    onStopVideo={stopVideoRecording}
                    onStartAudio={startAudioRecording}
                    onStopAudio={stopAudioRecording}
                  />
                ))}
              </div>
              
              <div className="mt-10 pb-20">
                <button 
                  onClick={sendAllEvidenceToAll}
                  className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black text-sm shadow-2xl shadow-slate-200 flex items-center justify-center gap-3 active:scale-95 transition-transform uppercase tracking-widest"
                >
                  <AlertCircle className="w-6 h-6 text-brand-pink" />
                  🚨 Send All Evidence to All
                </button>
                <p className="text-center mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                  Sends location, video & audio to everyone
                </p>
              </div>
            </div>
            
            <button 
              onClick={() => setShowAddContactModal(true)}
              className="absolute bottom-8 right-6 w-16 h-16 bg-brand-pink text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-transform z-10"
            >
              <Plus className="w-8 h-8" />
            </button>

            {/* Add Contact Modal */}
            <AnimatePresence>
              {showAddContactModal && (
                <div className="fixed inset-0 z-[100] flex items-end justify-center px-4 pb-8">
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setShowAddContactModal(false)}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                  />
                  <motion.div 
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    className="relative w-full max-w-md bg-white rounded-[40px] p-8 shadow-2xl"
                  >
                    <div className="w-12 h-1.5 bg-slate-100 rounded-full mx-auto mb-8" />
                    <h3 className="text-2xl font-black text-slate-900 mb-2">Add Trusted Contact</h3>
                    <p className="text-sm text-slate-500 font-medium mb-8">They will be notified during emergencies.</p>
                    
                    <div className="space-y-6">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Full Name</label>
                        <input 
                          type="text" 
                          value={newContactName}
                          onChange={(e) => setNewContactName(e.target.value)}
                          placeholder="e.g. John Doe"
                          className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 font-bold focus:outline-none focus:border-brand-pink transition-colors"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Phone Number</label>
                        <input 
                          type="tel" 
                          value={newContactPhone}
                          onChange={(e) => setNewContactPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 font-bold focus:outline-none focus:border-brand-pink transition-colors"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 pt-4">
                        <button 
                          onClick={() => setShowAddContactModal(false)}
                          className="py-4.5 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-transform"
                        >
                          Cancel
                        </button>
                        <button 
                          onClick={handleAddContact}
                          className="py-4.5 bg-brand-pink text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-brand-pink/20 active:scale-95 transition-transform"
                        >
                          Save Contact
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        );

      case 'SAFE_PLACES':
        const filteredPlaces = activeFilter === 'All' 
          ? safePlaces 
          : safePlaces.filter(p => p.type === activeFilter);

        return (
          <div className="flex-1 flex flex-col relative bg-white">
            <Header title={t.safePlaces} onBack={() => setCurrentScreen('HOME')} />
            
            {/* Horizontal Filters Row - Static below header */}
            <div className="px-6 py-4 flex gap-3 overflow-x-auto no-scrollbar bg-white border-b border-slate-50">
              {(['All', 'Police', 'Hospital', 'Pharmacy'] as const).map(filter => (
                <button
                  key={filter}
                  onClick={() => {
                    setActiveFilter(filter);
                    setSelectedPlace(null);
                  }}
                  className={cn(
                    "px-6 py-2.5 rounded-full text-[10px] font-black whitespace-nowrap transition-all active:scale-95 border uppercase tracking-widest",
                    activeFilter === filter 
                      ? "bg-slate-900 text-white border-slate-900 shadow-md" 
                      : "bg-slate-50 text-slate-500 border-slate-100"
                  )}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="flex-1 relative flex flex-col overflow-hidden">
              {/* Map Section - Occupying top 40% */}
              <div className="h-[40%] relative bg-slate-100 overflow-hidden">
                {userLocation ? (
                  <div className="relative w-full h-full">
                    <img 
                      src={`https://picsum.photos/seed/${userLocation.latitude}/800/1200`} 
                      alt="Map" 
                      className="w-full h-full object-cover opacity-40 grayscale"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 opacity-10 pointer-events-none" 
                         style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-50">
                    <div className="text-center p-8">
                      <Loader2 className="w-8 h-8 animate-spin text-slate-300 mx-auto mb-4" />
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Locating...</p>
                    </div>
                  </div>
                )}
                
                {/* Map Markers */}
                {userLocation && filteredPlaces.map((place, idx) => {
                  const isSelected = selectedPlace?.name === place.name;
                  const Icon = place.type === 'Police' ? Shield : place.type === 'Hospital' ? Plus : place.type === 'Pharmacy' ? Star : Navigation;
                  
                  return (
                    <motion.button
                      key={idx}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setSelectedPlace(place)}
                      className="absolute z-20"
                      style={{ 
                        top: `${20 + (idx * 15) % 60}%`, 
                        left: `${10 + (idx * 20) % 80}%` 
                      }}
                    >
                      <div className="relative group">
                        <div className={cn(
                          "absolute -inset-3 rounded-full transition-all duration-500",
                          isSelected ? "bg-brand-pink/30 animate-pulse scale-150" : "bg-emerald-500/20 animate-ping"
                        )} />
                        <div className={cn(
                          "relative p-2.5 rounded-xl text-white shadow-xl transition-all duration-300 border-2 border-white",
                          isSelected ? "bg-brand-pink scale-125 z-30 rounded-full" : 
                          place.type === 'Police' ? "bg-blue-600" :
                          place.type === 'Hospital' ? "bg-red-600" :
                          place.type === 'Pharmacy' ? "bg-emerald-600" : "bg-slate-600"
                        )}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </motion.button>
                  );
                })}

                {/* Current Location Marker */}
                {userLocation && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                    <div className="relative">
                      <div className="absolute -inset-8 animate-ping rounded-full bg-blue-500/10" />
                      <div className="w-6 h-6 bg-white rounded-full border-4 border-blue-600 shadow-2xl flex items-center justify-center">
                        <div className="w-2 h-2 bg-blue-600 rounded-full" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Map Controls */}
                <div className="absolute bottom-6 right-6 flex flex-col gap-3 z-40">
                  <button 
                    onClick={() => userLocation && fetchNearbySafePlaces(userLocation)}
                    className="p-3 bg-white rounded-xl text-slate-700 shadow-xl border border-slate-100 active:scale-95 transition-transform"
                  >
                    <Navigation className={cn("w-4 h-4", isLoadingPlaces && "animate-spin text-brand-purple")} />
                  </button>
                </div>
              </div>

              {/* Draggable Bottom Sheet - Starting from mid-screen */}
              <motion.div 
                initial={{ y: "40%" }}
                animate={{ y: selectedPlace ? 0 : "40%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="absolute inset-x-0 bottom-0 top-0 bg-white rounded-t-[40px] shadow-[0_-20px_50px_-12px_rgba(0,0,0,0.15)] z-50 flex flex-col"
              >
                <div className="w-12 h-1.5 bg-slate-100 rounded-full mx-auto mt-4 mb-2 shrink-0" />
                
                <div className="flex-1 overflow-y-auto custom-scrollbar px-8 pb-12">
                  {locationError ? (
                    <div className="text-center py-12">
                      <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                      <p className="text-sm font-bold text-slate-800">{locationError}</p>
                    </div>
                  ) : (
                    <>
                      {selectedPlace ? (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="mb-10 pt-4"
                        >
                          <div className="flex items-start justify-between mb-6">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-3">
                                <span className="px-2.5 py-1 bg-slate-900 text-white text-[8px] font-black rounded-full uppercase tracking-widest">
                                  {selectedPlace.type}
                                </span>
                                <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Open 24/7</span>
                              </div>
                              <h3 className="text-3xl font-black text-slate-900 leading-tight mb-2">{selectedPlace.name}</h3>
                              <p className="text-sm text-slate-500 font-medium leading-relaxed">{selectedPlace.address}</p>
                            </div>
                            <button 
                              onClick={() => setSelectedPlace(null)}
                              className="p-3 bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                            >
                              <Plus className="w-6 h-6 rotate-45" />
                            </button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <button 
                              onClick={() => openDirections(selectedPlace)}
                              className="flex-1 py-4.5 bg-slate-900 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-transform"
                            >
                              <Navigation className="w-5 h-5" />
                              DIRECTIONS
                            </button>
                            <button 
                              onClick={() => alert(`Calling ${selectedPlace.name}...`)}
                              className="flex-1 py-4.5 bg-white text-slate-900 border-2 border-slate-100 rounded-2xl font-black text-xs flex items-center justify-center gap-3 active:scale-95 transition-transform"
                            >
                              <Phone className="w-5 h-5" />
                              CALL NOW
                            </button>
                          </div>
                        </motion.div>
                      ) : (
                        <div className="mb-10 pt-6">
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Safety Zones</h3>
                            <span className="text-[10px] font-black text-brand-purple bg-brand-light-pink px-3 py-1.5 rounded-full uppercase tracking-widest">
                              {filteredPlaces.length} Found
                            </span>
                          </div>
                          <p className="text-sm text-slate-400 font-medium">Find the closest secure location</p>
                        </div>
                      )}

                      <div className="space-y-6">
                        {isLoadingPlaces ? (
                          <div className="flex flex-col items-center justify-center py-20">
                            <Loader2 className="w-10 h-10 animate-spin text-brand-purple mb-6" />
                            <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Scanning Area...</p>
                          </div>
                        ) : filteredPlaces.length > 0 ? (
                          filteredPlaces.filter(p => p.name !== selectedPlace?.name).map((place, idx) => {
                            const Icon = place.type === 'Police' ? Shield : place.type === 'Hospital' ? Plus : place.type === 'Pharmacy' ? Star : Navigation;
                            const isNearest = idx === 0 && activeFilter === 'All';
                            
                            return (
                              <motion.div 
                                key={idx} 
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="flex items-center gap-5 p-4 rounded-[28px] bg-slate-50/50 border border-slate-100 hover:border-brand-pink/20 hover:bg-white hover:shadow-2xl cursor-pointer transition-all group"
                                onClick={() => setSelectedPlace(place)}
                              >
                                <div className={cn(
                                  "w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all group-hover:scale-110",
                                  place.type === 'Police' ? "bg-blue-100 text-blue-600" : 
                                  place.type === 'Hospital' ? "bg-red-100 text-red-600" : 
                                  place.type === 'Pharmacy' ? "bg-emerald-100 text-emerald-600" : 
                                  "bg-slate-200 text-slate-600"
                                )}>
                                  <Icon className="w-6 h-6" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="text-sm font-black text-slate-800 group-hover:text-slate-900 transition-colors">{place.name}</h4>
                                    {isNearest && (
                                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-[7px] font-black rounded-full uppercase tracking-widest">
                                        Nearest
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{place.type}</span>
                                    <div className="w-1 h-1 bg-slate-200 rounded-full" />
                                    <span className="text-[9px] font-black text-emerald-500">0.4 KM</span>
                                  </div>
                                </div>
                                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-sm border border-slate-100 group-hover:bg-slate-900 group-hover:text-white transition-all">
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </motion.div>
                            );
                          })
                        ) : (
                          <div className="text-center py-20">
                            <MapPin className="w-12 h-12 text-slate-200 mx-auto mb-6" />
                            <p className="text-base font-bold text-slate-800 mb-2">No {activeFilter} found</p>
                            <p className="text-xs text-slate-400">Try searching in a wider area</p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        );

      case 'AI_ASSISTANT':
        return (
          <div className="flex-1 flex flex-col relative">
            <Header title="AI Safety Assistant" onBack={() => setCurrentScreen('HOME')} />
            
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {messages.map(msg => (
                <div key={msg.id} className={cn(
                  "flex flex-col max-w-[85%]",
                  msg.sender === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                )}>
                  <div className={cn(
                    "p-4 rounded-2xl text-sm leading-relaxed shadow-sm",
                    msg.sender === 'user' 
                      ? "bg-brand-purple text-white rounded-tr-none" 
                      : "bg-white text-slate-800 border border-slate-100 rounded-tl-none"
                  )}>
                    <div className="prose prose-sm max-w-none prose-slate">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                    
                    {msg.isEmergency && msg.sender === 'ai' && (
                      <div className="mt-4 pt-4 border-t border-slate-100">
                        <button 
                          onClick={() => setShowEmergencyModal(true)}
                          className="w-full py-3 bg-red-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 animate-pulse shadow-lg shadow-red-200"
                        >
                          <AlertCircle className="w-5 h-5" />
                          🚨 Send Emergency Alert
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
              
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {QUICK_SUGGESTIONS.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(suggestion)}
                      className="px-4 py-2 bg-white border border-brand-pink/20 text-brand-purple text-xs font-medium rounded-full hover:bg-brand-light-pink transition-colors shadow-sm"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-6 bg-white border-t border-slate-100">
              <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-200">
                <input 
                  type="text" 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask for safety help..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-2 py-2"
                />
                <button 
                  onClick={() => handleSendMessage()}
                  className="p-3 bg-brand-purple text-white rounded-xl shadow-lg shadow-brand-purple/20 hover:scale-105 transition-transform"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Emergency Alert Modal */}
            <AnimatePresence>
              {showEmergencyModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end"
                >
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    className="w-full bg-white rounded-t-[32px] p-8 shadow-2xl"
                  >
                    <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-8" />
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Emergency Message Ready</h3>
                    <p className="text-sm text-slate-500 mb-6">This message will be sent to all your trusted contacts.</p>
                    
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 mb-8">
                      <p className="text-sm text-slate-700 leading-relaxed italic">
                        "Emergency! I may be in danger. Please help me. My live location: {userLocation ? `https://maps.google.com/?q=${userLocation.latitude},${userLocation.longitude}` : '[User Location Link]'}"
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <button 
                        onClick={() => {
                          const msg = `Emergency! I may be in danger. Please help me. My live location: ${userLocation ? `https://maps.google.com/?q=${userLocation.latitude},${userLocation.longitude}` : '[User Location Link]'}`;
                          navigator.clipboard.writeText(msg);
                          alert("Message copied to clipboard!");
                        }}
                        className="py-4 bg-slate-100 text-slate-700 rounded-2xl font-bold text-sm flex items-center justify-center gap-2"
                      >
                        Copy Message
                      </button>
                      <button 
                        onClick={() => {
                          alert("Sharing emergency alert...");
                          setShowEmergencyModal(false);
                          setCurrentScreen('SOS_SUCCESS');
                        }}
                        className="py-4 bg-brand-pink text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-pink/20"
                      >
                        Share Alert
                      </button>
                    </div>
                    
                    <button 
                      onClick={() => setShowEmergencyModal(false)}
                      className="w-full py-4 text-slate-400 font-bold text-sm"
                    >
                      Cancel
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );

      case 'SETTINGS':
        return (
          <div className="flex-1 flex flex-col">
            <Header title={t.settings} onBack={() => setCurrentScreen('HOME')} />
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
              
              {/* Language Selection */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-800">{t.language}</h3>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['English', 'Hindi', 'Kannada'] as Language[]).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setAppSettings(prev => ({ ...prev, language: lang }))}
                      className={cn(
                        "py-2 rounded-xl text-xs font-semibold transition-all",
                        appSettings.language === lang 
                          ? "bg-brand-purple text-white shadow-md" 
                          : "bg-slate-50 text-slate-500 border border-slate-100"
                      )}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-4 flex items-center justify-between border-b border-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-50 rounded-lg text-purple-600">
                      <Volume2 className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{t.alertSound}</span>
                  </div>
                  <Toggle 
                    enabled={appSettings.alertSound} 
                    onChange={(val) => setAppSettings(prev => ({ ...prev, alertSound: val }))} 
                  />
                </div>

                <div className="p-4 flex items-center justify-between border-b border-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-pink-50 rounded-lg text-pink-600">
                      <Vibrate className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{t.vibration}</span>
                  </div>
                  <Toggle 
                    enabled={appSettings.vibration} 
                    onChange={(val) => setAppSettings(prev => ({ ...prev, vibration: val }))} 
                  />
                </div>

                <div className="p-4 flex items-center justify-between border-b border-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-brand-light-pink rounded-lg text-brand-pink">
                      <Mic className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{t.voiceProtection}</span>
                  </div>
                  <Toggle 
                    enabled={appSettings.voiceProtection} 
                    onChange={(val) => setAppSettings(prev => ({ ...prev, voiceProtection: val }))} 
                  />
                </div>

                <div className="p-4 flex items-center justify-between border-b border-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{t.locationSharing}</span>
                  </div>
                  <Toggle 
                    enabled={appSettings.locationSharing} 
                    onChange={(val) => setAppSettings(prev => ({ ...prev, locationSharing: val }))} 
                  />
                </div>

                <div className="p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                        <SignalLow className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-700">{t.lowNetworkSMS}</span>
                    </div>
                    <Toggle 
                      enabled={appSettings.lowNetworkSMS} 
                      onChange={(val) => setAppSettings(prev => ({ ...prev, lowNetworkSMS: val }))} 
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 ml-10">
                    Sends emergency alerts using SMS when data is unavailable
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button 
                  onClick={() => setCurrentScreen('CONTACTS')}
                  className="w-full p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                      <User className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-700">{t.manageContacts}</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-brand-purple transition-colors" />
                </button>

                <button 
                  onClick={() => handleFakeCallTrigger('Mom')}
                  className="w-full p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                      <Vibrate className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-700">Simulate Phone Shake</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-amber-500 transition-colors" />
                </button>

                <button 
                  onClick={triggerVoiceDistress}
                  className="w-full p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-50 rounded-lg text-red-600">
                      <Bell className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-700">Simulate Scream Detection</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-red-500 transition-colors" />
                </button>

                <button 
                  onClick={triggerVoiceDistress}
                  className="w-full p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-50 rounded-lg text-orange-600">
                      <Mic className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-700">Simulate Voice Distress</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-orange-500 transition-colors" />
                </button>

                <button 
                  onClick={handleSOS}
                  className="w-full p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-50 rounded-lg text-red-600">
                      <Bell className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-700">{t.testSOS}</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-red-500 transition-colors" />
                </button>
              </div>

              {/* About Section */}
              <div className="bg-brand-light-pink/30 p-6 rounded-3xl border border-brand-pink/10">
                <div className="flex items-center gap-3 mb-3">
                  <Info className="w-5 h-5 text-brand-pink" />
                  <h3 className="font-bold text-slate-800">{t.about}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.aboutText}
                </p>
              </div>

              {/* Footer */}
              <div className="text-center pb-8">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{t.version}</p>
                <p className="text-[10px] font-medium text-slate-300">{t.hackathon}</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="mobile-container relative overflow-hidden">
      {renderScreen()}

      {/* Recording Overlay */}
      <AnimatePresence>
        {(isRecordingVideo || isRecordingAudio) && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-slate-900/90 backdrop-blur-md rounded-full border border-white/10 flex items-center gap-4 shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-black text-white uppercase tracking-widest">
                {isRecordingVideo ? "Video Recording" : "Audio Recording"}
              </span>
              {isRecordingAudio && (
                <div className="flex items-center gap-0.5 ml-2 h-3">
                  {[1, 2, 3, 4, 5].map(i => (
                    <motion.div
                      key={i}
                      animate={{ height: [4, 12, 4] }}
                      transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                      className="w-0.5 bg-brand-purple rounded-full"
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="w-px h-4 bg-white/20" />
            <span className="text-xs font-mono text-white font-bold">{formatTime(recordingTimer)}</span>
            <button 
              onClick={() => isRecordingVideo ? stopVideoRecording() : stopAudioRecording()}
              className="ml-2 p-1.5 bg-red-500 rounded-lg text-white active:scale-90 transition-transform"
            >
              <Shield className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Distress Detection Overlay */}
      <AnimatePresence>
        {distressDetected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-red-600 flex flex-col items-center justify-center p-8 text-white text-center"
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mb-8"
            >
              <AlertCircle className="w-12 h-12" />
            </motion.div>
            
            <h2 className="text-2xl font-black mb-2 uppercase tracking-tighter">Distress Detected</h2>
            <p className="text-lg font-medium mb-12 opacity-90">Sending emergency alert to trusted contacts...</p>
            
            <div className="relative w-32 h-32 flex items-center justify-center mb-12">
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="60"
                  fill="none"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r="60"
                  fill="none"
                  stroke="white"
                  strokeWidth="8"
                  strokeDasharray="377"
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: 377 }}
                  transition={{ duration: 5, ease: "linear" }}
                />
              </svg>
              <span className="text-5xl font-black">{countdown}</span>
            </div>

            <button
              onClick={cancelDistress}
              className="px-12 py-4 bg-white text-red-600 rounded-2xl font-black uppercase tracking-widest shadow-2xl active:scale-95 transition-transform"
            >
              Cancel
            </button>
            
            <p className="mt-8 text-xs font-bold opacity-60 uppercase tracking-widest">
              Live location will be attached
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Bottom Navigation (Only on main screens) */}
      {['HOME', 'CONTACTS', 'SAFE_PLACES', 'AI_ASSISTANT', 'SETTINGS', 'SAFETY_CENTER'].includes(currentScreen) && (
        <BottomNav current={currentScreen} onChange={setCurrentScreen} />
      )}
    </div>
  );
}
