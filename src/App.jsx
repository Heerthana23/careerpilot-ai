
import React from "react";
import CareerProfile from "./CareerProfile";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness,
  Check, CheckCircle2, ChevronDown, CircleHelp, Clock3, Command,
  FileText, Filter, GraduationCap, LayoutDashboard, Menu,
  MessageCircle, MoreHorizontal, Plus, Search, Send, Settings,
  ShieldCheck, Sparkles, Target, TrendingUp, UploadCloud, X, UserRound,
  MapPin, Bookmark, CalendarDays, CircleCheckBig, FileSearch,
  WandSparkles
} from "lucide-react";

const initialJobs = [
  { id: 1, role: "Software Engineering Intern", company: "99x", location: "Colombo / Hybrid", type: "Internship", salary: "Not disclosed", match: 94, tags: ["React", "JavaScript", "Git"], posted: "2 days ago", color: "violet" },
  { id: 2, role: "IT Support Associate", company: "Hayleys", location: "Colombo", type: "Full-time", salary: "Negotiable", match: 88, tags: ["Networking", "Windows", "Troubleshooting"], posted: "1 day ago", color: "blue" },
  { id: 3, role: "Junior Data Analyst", company: "hSenid", location: "Sri Lanka / Hybrid", type: "Entry-level", salary: "Not disclosed", match: 83, tags: ["SQL", "Python", "Excel"], posted: "3 days ago", color: "green" },
  { id: 4, role: "QA Engineering Intern", company: "WSO2", location: "Colombo", type: "Internship", salary: "Not disclosed", match: 79, tags: ["Testing", "API", "JavaScript"], posted: "4 days ago", color: "orange" }
];

const PROFILE_STORAGE_KEY = "careerpilot_profile";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://careerpilot-ai-backend-two.vercel.app";

// Profile fields are stored as text by CareerProfile.jsx, but older versions
// may store them as arrays. Always normalize before using array methods.
function toArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function getCareerProfile() {
  const fallback = {
    fullName: "Heerthana Udayakumar",
    education: "Fourth-year Bachelor of Information Technology (Hons) undergraduate",
    specialization: "Networking and Mobile Computing",
    location: "Wattala, Sri Lanka",
    skills: "Python, JavaScript, HTML, CSS, React, SQL, MySQL, Git, Docker, Networking",
    interests: "Software Engineering, Data Analysis, Cybersecurity, Cloud Computing",
    careerGoal: "Software Engineering",
    experience: "Academic Project Experience",
    about: "Interested in software development, networking and practical technology projects."
  };

  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!stored) return { ...fallback, skills: toArray(fallback.skills), interests: toArray(fallback.interests) };
    const parsed = JSON.parse(stored);
    const profile = { ...fallback, ...(parsed && typeof parsed === "object" ? parsed : {}) };
    return {
      ...profile,
      skills: toArray(profile.skills ?? profile.technicalSkills),
      interests: toArray(profile.interests),
    };
  } catch (error) {
    console.warn("Could not load CareerPilot profile:", error);
    return { ...fallback, skills: toArray(fallback.skills), interests: toArray(fallback.interests) };
  }
}

function normalizeSkill(skill) {
  const value = String(skill || "").toLowerCase().trim().replace(/\.js$/, "");
  const aliases = {
    "react.js": "react", "reactjs": "react", "javascript": "javascript",
    "js": "javascript", "html5": "html", "css3": "css", "postgresql": "sql",
    "postgres": "sql", "rest apis": "api", "rest api": "api",
    "api integration": "api", "computer networking": "networking",
    "network administration": "networking", "git/github": "git"
  };
  return aliases[value] || value;
}

function calculateJobMatch(job, profile) {
  const userSkills = toArray(profile?.skills).map(normalizeSkill);
  const jobSkills = toArray(job?.tags).map(normalizeSkill);
  if (!userSkills.length || !jobSkills.length) return 0;
  const matched = jobSkills.filter((skill) => userSkills.includes(skill));
  return Math.round((matched.length / jobSkills.length) * 100);
}

function analyzeCareerProfile(profile) {
  const skills = toArray(profile?.skills);
  const interests = toArray(profile?.interests);
  const recommendedSkills = [
    "TypeScript", "Unit Testing", "REST API Integration", "CI/CD", "AWS", "Problem Solving"
  ];
  const existing = skills.map(normalizeSkill);
  const missingSkills = recommendedSkills.filter(
    (skill) => !existing.includes(normalizeSkill(skill))
  );
  return {
    skills,
    interests,
    totalSkills: skills.length,
    totalInterests: interests.length,
    strengths: skills.slice(0, 6),
    missingSkills,
  };
}

const navGroups = [
  {
    label: "WORKSPACE",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "assistant", label: "AI Career Assistant", icon: Sparkles, badge: "AI" },
      { id: "jobs", label: "Find Jobs", icon: Search },
      { id: "applications", label: "My Applications", icon: BriefcaseBusiness, count: "4" }
    ]
  },
  {
    label: "MY CAREER",
    items: [
      { id: "cv", label: "CV & Profile", icon: FileText },
      { id: "career-profile", label: "Career Profile", icon: UserRound },
      { id: "analysis", label: "Career Analysis", icon: Activity, badge: "NEW" },
      { id: "interview", label: "Interview Prep", icon: MessageCircle }
    ]
  }
];

function App() {
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [profile, setProfile] = useState(() => getCareerProfile());

  // Keep dashboard analysis and job matching in sync with profile edits.
  useEffect(() => {
    const refreshProfile = () => setProfile(getCareerProfile());
    refreshProfile();
    window.addEventListener("careerpilot-profile-updated", refreshProfile);
    window.addEventListener("storage", refreshProfile);
    return () => {
      window.removeEventListener("careerpilot-profile-updated", refreshProfile);
      window.removeEventListener("storage", refreshProfile);
    };
  }, [active]);

  const careerAnalysis = useMemo(() => analyzeCareerProfile(profile), [profile]);

  // Backend connection status
  const [backendStatus, setBackendStatus] = useState("Connecting...");

  useEffect(() => {
    fetch(`${API_BASE_URL}/health`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend unavailable");
        }
        return response.json();
      })
      .then((data) => {
        setBackendStatus(
          data.status === "healthy" ? "Connected" : "Unavailable"
        );
      })
      .catch(() => {
        setBackendStatus("Disconnected");
      });
  }, []);

  const [messages, setMessages] = useState([
    {
      from: "ai",
      text: "Hi there! I'm your CareerPilot AI assistant. I can help you discover opportunities, understand your CV, prepare applications and get ready for interviews.\n\nWhat would you like to work on today?"
    }
  ]);

  const [savedJobs, setSavedJobs] = useState([]);

  const [applications, setApplications] = useState([
    { role: "Frontend Developer Intern", company: "CodeGen", date: "Dec 12, 2026", status: "Interview" },
    { role: "IT Support Intern", company: "Softlogic", date: "Dec 10, 2026", status: "Applied" },
    { role: "Software Engineer Intern", company: "IFS", date: "Dec 08, 2026", status: "Under review" },
    { role: "Trainee QA Engineer", company: "Virtusa", date: "Dec 05, 2026", status: "Rejected" }
  ]);

  const [cvName, setCvName] = useState("");
  const [toast, setToast] = useState("");
  const fileRef = useRef(null);

  const notify = (text) => {
    setToast(text);
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(""), 2600);
  };

  // Send messages to the FastAPI backend
  const sendMessage = async (text = query) => {
    const clean = text.trim();

    if (!clean || isSending) return;

    // Send the previous conversation to the backend so the AI can follow context.
    const history = messages
      .filter((item) =>
        (item.from === "user" || item.from === "ai") &&
        item.text !== "Thinking..."
      )
      .slice(-10)
      .map((item) => ({
        role: item.from === "user" ? "user" : "assistant",
        content: item.text
      }));

    // Include the saved profile in the prompt so answers can be personalized.
    const currentProfile = getCareerProfile();
    const profileLines = [
      currentProfile.fullName && `Name: ${currentProfile.fullName}`,
      currentProfile.education && `Education: ${currentProfile.education}`,
      currentProfile.specialization && `Specialization: ${currentProfile.specialization}`,
      currentProfile.location && `Location: ${currentProfile.location}`,
      currentProfile.skills.length && `Technical skills: ${currentProfile.skills.join(", ")}`,
      currentProfile.interests.length && `Interests: ${currentProfile.interests.join(", ")}`,
      currentProfile.experience && `Experience level: ${currentProfile.experience}`,
      currentProfile.careerGoal && `Career goal: ${currentProfile.careerGoal}`,
      currentProfile.about && `Additional information: ${currentProfile.about}`
    ].filter(Boolean);
    const profileContext = profileLines.length
      ? `User career profile:\n${profileLines.join("\n")}\n\nUser's question: `
      : "";

    setQuery("");
    setActive("assistant");

    setMessages((prev) => [
      ...prev,
      { from: "user", text: clean },
      { from: "ai", text: "Thinking..." }
    ]);

    setIsSending(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: profileContext ? profileContext + clean : clean,
          history: history
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to get an AI response."
        );
      }

      setMessages((prev) => {
        const updated = [...prev];

        updated[updated.length - 1] = {
          from: "ai",
          text: data.reply
        };

        return updated;
      });

    } catch (error) {
      setMessages((prev) => {
        const updated = [...prev];

        updated[updated.length - 1] = {
          from: "ai",
          text: `Sorry, I couldn't get a response. ${error.message}`
        };

        return updated;
      });

    } finally {
      setIsSending(false);
    }
  };

  const toggleSave = (id) => {
    setSavedJobs((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );

    notify(
      savedJobs.includes(id)
        ? "Job removed from saved list"
        : "Job saved to your list"
    );
  };

  const addApplication = (job) => {
    setApplications((prev) => [
      {
        role: job.role,
        company: job.company,
        date: "Today",
        status: "Saved"
      },
      ...prev
    ]);

    notify("Added to your application tracker");
  };

  const onFile = (file) => {
    if (!file) return;

    if (
      (file.type && file.type !== "application/pdf") ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      notify("Please choose a PDF CV");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      notify("Please choose a PDF smaller than 10 MB");
      return;
    }
    setCvName(file.name);
    notify("CV selected successfully");
  };

  const pageTitle = useMemo(() => ({
    overview: "Overview",
    assistant: "AI Career Assistant",
    jobs: "Find Jobs",
    applications: "My Applications",
    cv: "CV & Profile",
    "career-profile": "Career Profile",
    analysis: "Career Analysis",
    interview: "Interview Prep"
  }[active]), [active]);

  const navigate = (id) => {
    setActive(id);
    setMobileOpen(false);
  };

  return (
    <div className="app-shell">
      <CareerAnalysisStyle />

      {mobileOpen && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-mark">
            <Command size={21} strokeWidth={2.5} />
          </div>

          <div>
            <div className="brand-name">
              CareerPilot <span>AI</span>
            </div>
            <div className="brand-caption">
              YOUR CAREER, IN MOTION
            </div>
          </div>

          <button
            className="icon-button sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <button
          className="new-chat"
          onClick={() => {
            setMessages([
              {
                from: "ai",
                text: "Hello! What career goal can I help you with today?"
              }
            ]);
            navigate("assistant");
          }}
        >
          <Plus size={17} />
          New conversation
          <span>⌘ K</span>
        </button>

        <nav className="side-nav">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>

              {group.items.map(({ id, label, icon: Icon, badge, count }) => (
                <button
                  key={id}
                  className={`nav-item ${active === id ? "active" : ""}`}
                  onClick={() => navigate(id)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>

                  {badge && <span className="nav-ai">{badge}</span>}
                  {count && <span className="nav-count">{count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <div className="sidebar-tip">
          <div className="tip-icon">
            <Sparkles size={17} />
          </div>

          <div className="tip-title">
            Make your next move count
          </div>

          <p>
            Complete your career profile to get more relevant job matches.
          </p>

          <button onClick={() => navigate("career-profile")}>
            Complete profile <ArrowRight size={14} />
          </button>
        </div>

        <button
          className="nav-item settings-link"
          onClick={() => notify("Settings will be available in a future phase")}
        >
          <Settings size={18} />
          Settings
        </button>

        <div className="user-profile">
          <div className="avatar">HU</div>

          <div className="user-meta">
            <strong>{profile?.fullName || "Your profile"}</strong>
            <span>Free plan · Sri Lanka</span>
          </div>

          <MoreHorizontal size={19} className="muted-icon" />
        </div>
      </aside>

      <main className="main-area">

        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span> <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="location-pill">
              <MapPin size={14} />
              Sri Lanka
              <ChevronDown size={13} />
            </div>

            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => notify("You're all caught up")}
            >
              <Bell size={18} />
              <i />
            </button>

            <div className="top-avatar">HU</div>
          </div>
        </header>

        <div className={`backend-status ${backendStatus === "Connected" ? "is-connected" : ""}`}>
          <span className="backend-status-dot" />
          Backend {backendStatus}
        </div>

        <div className="page-content">

          {active === "overview" && (
            <Overview
              navigate={navigate}
              jobs={initialJobs.map((job) => ({ ...job, match: calculateJobMatch(job, profile) }))}
              applications={applications}
              cvName={cvName}
              profile={profile}
              careerAnalysis={careerAnalysis}
            />
          )}

          {active === "assistant" && (
            <Assistant
              messages={messages}
              query={query}
              setQuery={setQuery}
              sendMessage={sendMessage}
              isSending={isSending}
            />
          )}

          {active === "jobs" && (
            <Jobs
              savedJobs={savedJobs}
              toggleSave={toggleSave}
              addApplication={addApplication}
              notify={notify}
              profile={profile}
            />
          )}

          {active === "applications" && (
            <Applications applications={applications} />
          )}

          {active === "career-profile" && <CareerProfile />}

          {active === "analysis" && (
            <CareerAnalysis
              profile={profile}
              analysis={careerAnalysis}
              navigate={navigate}
              sendMessage={sendMessage}
            />
          )}

          {active === "cv" && (
            <CV
              cvName={cvName}
              fileRef={fileRef}
              onFile={onFile}
              notify={notify}
            />
          )}

          {active === "interview" && (
            <Interview notify={notify} />
          )}

        </div>

        <footer className="footer">
          <span>© 2026 CareerPilot AI</span>

          <span>
            <ShieldCheck size={13} />
            Your career data stays yours
          </span>

          <button onClick={() => notify("Help centre coming soon")}>
            <CircleHelp size={13} />
            Help centre
          </button>
        </footer>
      </main>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={(e) => onFile(e.target.files?.[0])}
      />
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function Overview({ navigate, jobs, applications, cvName, profile, careerAnalysis }) {
  return (
    <>
      <PageHeading
        eyebrow="YOUR CAREER WORKSPACE"
        title={`Welcome back, ${(profile?.fullName || "there").split(" ")[0]} 👋`}
        description="Here's what's happening with your career journey."
        action={
          <button
            className="primary-button"
            onClick={() => navigate("assistant")}
          >
            <Sparkles size={16} /> Ask CareerPilot
          </button>
        }
      />

      <div className="stats-grid">
        <StatCard
          icon={Target}
          label="Profile strength"
          value={cvName ? "65%" : "35%"}
          change="+12% this week"
          tone="purple"
        />

        <StatCard
          icon={BriefcaseBusiness}
          label="Jobs matched"
          value="12"
          change="4 new this week"
          tone="blue"
        />

        <StatCard
          icon={FileText}
          label="Applications"
          value={applications.length.toString()}
          change="2 in progress"
          tone="green"
        />

        <StatCard
          icon={Activity}
          label="Interview readiness"
          value="72%"
          change="Keep practising"
          tone="orange"
        />
      </div>

      <div className="overview-grid">
        <section className="panel career-panel">
          <div className="panel-heading">
            <div>
              <h2>Career profile</h2>
              <p>Your profile helps us find the right opportunities.</p>
            </div>

            <button
              className="text-button"
              onClick={() => navigate("career-profile")}
            >
              Edit profile <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="profile-progress">
            <div className="progress-ring">
              <div>
                <strong>{cvName ? "65" : "35"}%</strong>
                <span>complete</span>
              </div>
            </div>

            <div className="progress-copy">
              <strong>
                {cvName ? "Good progress!" : "Let's build your profile"}
              </strong>

              <p>
                {cvName
                  ? "Your CV is uploaded. Add your preferences to improve job matches."
                  : "Add your CV and career preferences to unlock personalised recommendations."}
              </p>

              <button
                className="primary-button small"
                onClick={() => navigate("career-profile")}
              >
                {cvName ? "Improve profile" : "Complete your profile"}
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="checklist">
            <div>
              <CheckCircle2 className="done" size={17} />
              <span>Basic profile created</span>
              <small>Done</small>
            </div>

            <div>
              {cvName
                ? <CheckCircle2 className="done" size={17} />
                : <span className="empty-check" />}
              <span>Upload your latest CV</span>
              <small>{cvName ? "Done" : "Recommended"}</small>
            </div>

            <div>
              <span className="empty-check" />
              <span>Add preferred job roles</span>
              <small>To do</small>
            </div>
          </div>
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Application activity</h2>
              <p>Your recent job search progress.</p>
            </div>

            <button className="icon-button" aria-label="More">
              <MoreHorizontal size={19} />
            </button>
          </div>

          <div className="activity-summary">
            <div>
              <span className="activity-number">{applications.length}</span>
              <span className="activity-caption">Total applications</span>
            </div>

            <div className="activity-divider" />

            <div>
              <span className="activity-number">2</span>
              <span className="activity-caption">In progress</span>
            </div>
          </div>

          <div className="activity-list">
            {applications.slice(0, 3).map((a, i) => (
              <div className="activity-row" key={i}>
                <div className={`company-dot dot-${i}`}>
                  {a.company.slice(0, 1)}
                </div>

                <div className="activity-job">
                  <strong>{a.role}</strong>
                  <span>{a.company} · {a.date}</span>
                </div>

                <Status status={a.status} />
              </div>
            ))}
          </div>

          <button
            className="panel-bottom-link"
            onClick={() => navigate("applications")}
          >
            View all applications <ArrowRight size={14} />
          </button>
        </section>
      </div>

      <section className="panel analysis-summary-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">PROFILE INSIGHTS</div>
            <h2>Your career analysis</h2>
            <p>{careerAnalysis.totalSkills} skills and {careerAnalysis.totalInterests} career interests found in your profile.</p>
          </div>
          <button className="text-button" onClick={() => navigate("analysis")}>
            View analysis <ArrowRight size={14} />
          </button>
        </div>
        <div className="analysis-mini-stats">
          <div><strong>{careerAnalysis.totalSkills}</strong><span>Skills listed</span></div>
          <div><strong>{careerAnalysis.totalInterests}</strong><span>Interests</span></div>
          <div><strong>{careerAnalysis.missingSkills.length}</strong><span>Skills to explore</span></div>
        </div>
      </section>

      <section className="panel recommended-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">CURATED FOR YOU</div>
            <h2>Recommended opportunities</h2>
            <p>Explore roles that could be a good fit for your next step.</p>
          </div>

          <button
            className="text-button"
            onClick={() => navigate("jobs")}
          >
            Explore all jobs <ArrowRight size={14} />
          </button>
        </div>

        <div className="mini-job-grid">
          {jobs.slice(0, 3).map((job) => (
            <JobCard
              key={job.id}
              job={job}
              compact
              onSave={() => {}}
              onApply={() => navigate("jobs")}
            />
          ))}
        </div>
      </section>
    </>
  );
}

function StatCard({ icon: Icon, label, value, change, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={19} />
      </div>

      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>

      <div className="stat-change">
        <TrendingUp size={13} />
        {change}
      </div>
    </div>
  );
}

function Assistant({ messages, query, setQuery, sendMessage, isSending }) {
  const suggestions = [
    "Find software engineering internships in Sri Lanka",
    "Review my CV and suggest improvements",
    "Help me prepare for an interview",
    "Write a professional application email"
  ];

  return (
    <div className="assistant-page">
      <div className="assistant-intro">
        <div className="assistant-orb">
          <Sparkles size={25} />
        </div>

        <div className="eyebrow">
          YOUR PERSONAL CAREER COMPANION
        </div>

        <h1>What can I help you achieve?</h1>

        <p>
          Ask me about jobs, your CV, applications or your next career move.
        </p>
      </div>

      <div className="chat-window">
        <div className="chat-messages">
          {messages.map((m, i) => (
            <div className={`message ${m.from}`} key={i}>
              <div className={`message-avatar ${m.from}`}>
                {m.from === "ai" ? <Sparkles size={16} /> : "HU"}
              </div>

              <div className="message-content">
                <div className="message-name">
                  {m.from === "ai" ? "CareerPilot AI" : "You"}
                  <span>
                    {m.from === "ai" ? "Career assistant" : "Just now"}
                  </span>
                </div>

                <p style={{ whiteSpace: "pre-wrap" }}>{m.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="suggestion-area">
          <div className="suggestion-label">TRY ASKING</div>

          <div className="suggestions">
            {suggestions.map((s) => (
              <button
                key={s}
                disabled={isSending}
                onClick={() => sendMessage(s)}
              >
                {s} <ArrowUpRight size={13} />
              </button>
            ))}
          </div>
        </div>

        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Message CareerPilot..."
            rows={1}
            disabled={isSending}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />

          <div className="composer-bottom">
            <span>
              <ShieldCheck size={13} />
              Career guidance tailored to Sri Lanka
            </span>

            <button
              type="submit"
              disabled={!query.trim() || isSending}
              aria-label="Send message"
            >
              {isSending ? (
                <span>...</span>
              ) : (
                <Send size={17} />
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="preview-note">
        <Sparkles size={14} />
        CareerPilot is connected to your backend. AI responses require an
        available AI provider.
      </div>
    </div>
  );
}

function CareerAnalysis({ profile, analysis, navigate, sendMessage }) {
  const goal = profile?.careerGoal || "Not selected yet";
  const experience = profile?.experience || "Not specified";
  const location = profile?.location || "Not specified";

  return (
    <>
      <PageHeading
        eyebrow="UNDERSTAND YOUR NEXT STEP"
        title="Career analysis"
        description="A snapshot of your current skills, interests and development opportunities."
        action={<button className="primary-button" onClick={() => navigate("career-profile")}><UserRound size={15} /> Edit profile</button>}
      />

      <div className="stats-grid">
        <StatCard icon={CheckCircle2} label="Skills in your profile" value={String(analysis.totalSkills)} change="Your listed technical skills" tone="purple" />
        <StatCard icon={Sparkles} label="Career interests" value={String(analysis.totalInterests)} change="Areas you are interested in" tone="blue" />
        <StatCard icon={Target} label="Skills to explore" value={String(analysis.missingSkills.length)} change="Suggested development areas" tone="orange" />
        <StatCard icon={GraduationCap} label="Experience level" value={experience.length > 16 ? "Student" : experience} change="Based on your profile" tone="green" />
      </div>

      <div className="overview-grid">
        <section className="panel">
          <div className="panel-heading"><div><h2>Current career direction</h2><p>Your saved career profile at a glance.</p></div></div>
          <div className="career-facts">
            <div><span>Career goal</span><strong>{goal}</strong></div>
            <div><span>Education</span><strong>{profile?.education || "Not added yet"}</strong></div>
            <div><span>Specialization</span><strong>{profile?.specialization || "Not added yet"}</strong></div>
            <div><span>Location</span><strong>{location}</strong></div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading"><div><h2>Your strengths</h2><p>Skills currently recorded in your profile.</p></div></div>
          {analysis.strengths.length ? (
            <div className="job-tags analysis-tags">{analysis.strengths.map((skill) => <span key={skill}>{skill}</span>)}</div>
          ) : <div className="empty-state">Add your technical skills to see your strengths here.</div>}
          <button className="panel-bottom-link" onClick={() => navigate("career-profile")}>Update my skills <ArrowRight size={14} /></button>
        </section>
      </div>

      <section className="panel analysis-skills-panel">
        <div className="panel-heading"><div><h2>Skills worth developing</h2><p>These are general suggestions, not a judgement of your ability. Choose the ones relevant to your target role.</p></div></div>
        {analysis.missingSkills.length ? (
          <div className="recommended-skills">{analysis.missingSkills.map((skill) => <div className="recommended-skill" key={skill}><span><Plus size={14} />{skill}</span><small>Suggested</small></div>)}</div>
        ) : <p className="empty-state">Your profile already includes these suggested skills. Keep building practical experience.</p>}
      </section>

      <section className="panel analysis-skills-panel">
        <div className="panel-heading"><div><h2>Career interests</h2><p>Areas you selected in your profile.</p></div></div>
        {analysis.interests.length ? <div className="job-tags analysis-tags">{analysis.interests.map((interest) => <span key={interest}>{interest}</span>)}</div> : <div className="empty-state">No interests added yet. Update your career profile to get more relevant guidance.</div>}
        <button className="primary-button" onClick={() => sendMessage("Create a practical 6-month learning roadmap for my career goal. Use my saved career profile, current skills and interests. Give beginner-friendly weekly steps and project ideas.")}>Create my learning roadmap <ArrowRight size={15} /></button>
      </section>
    </>
  );
}

function Jobs({ savedJobs, toggleSave, addApplication, notify, profile }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Sri Lanka");

  const jobs = initialJobs
    .map((job) => ({ ...job, match: calculateJobMatch(job, profile) }))
    .filter(
      (j) =>
        (filter === "All" || j.type === filter) &&
        (`${j.role} ${j.company} ${j.tags.join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase())) &&
        (location === "All Sri Lanka" ||
          j.location.toLowerCase().includes(location.toLowerCase()))
    )
    .sort((a, b) => b.match - a.match);

  return (
    <>
      <PageHeading
        eyebrow="OPPORTUNITY DISCOVERY"
        title="Find your next opportunity"
        description="Explore roles selected for Sri Lankan job seekers."
        action={
          <button
            className="outline-button"
            onClick={() => notify("Job alerts will be available when job sources are connected")}
          >
            <Bell size={15} /> Job alerts
          </button>
        }
      />

      <div className="job-search-bar">
        <Search size={18} />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search job titles, companies or skills..."
        />

        <div className="search-divider" />
        <MapPin size={16} />

        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        >
          <option>All Sri Lanka</option>
          <option>Colombo</option>
        </select>

        <button className="primary-button" onClick={() => {}}>
          Search jobs
        </button>
      </div>

      <div className="filter-row">
        <div className="filter-tabs">
          {["All", "Internship", "Entry-level", "Full-time"].map((f) => (
            <button
              className={filter === f ? "selected" : ""}
              key={f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <span className="result-count">
          <Filter size={14} /> {jobs.length} opportunities
        </span>
      </div>

      {toArray(profile?.skills).length === 0 && (
        <div className="preview-note">
          <Sparkles size={14} /> Add your skills in Career Profile to calculate personalized job matches.
        </div>
      )}

      <div className="jobs-list">
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            saved={savedJobs.includes(job.id)}
            onSave={() => toggleSave(job.id)}
            onApply={() => addApplication(job)}
          />
        ))}
      </div>

      <div className="preview-note">
        <ShieldCheck size={14} />
        Sample listings for interface development only. Real job listings
        and source links will be integrated in a later phase.
      </div>
    </>
  );
}

function JobCard({ job, saved, onSave, onApply, compact = false }) {
  return (
    <article className={`job-card ${compact ? "compact" : ""}`}>
      <div className={`company-logo ${job.color}`}>
        {job.company.slice(0, 1)}
      </div>

      <div className="job-main">
        <div className="job-title-row">
          <h3>{job.role}</h3>

          <span className="match-pill">
            <Target size={12} />
            {job.match}% skill match
          </span>
        </div>

        <div className="job-company">
          {job.company}
          <span>·</span>
          <MapPin size={13} />
          {job.location}
        </div>

        <div className="job-tags">
          {job.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <div className="job-meta">
          <span>{job.type}</span>
          <span>·</span>
          <span>{job.salary}</span>
          <span>·</span>
          <span>{job.posted}</span>
        </div>
      </div>

      <div className="job-actions">
        <button
          className={`save-button ${saved ? "saved" : ""}`}
          onClick={onSave}
          aria-label="Save job"
        >
          <Bookmark
            size={17}
            fill={saved ? "currentColor" : "none"}
          />
        </button>

        {!compact && (
          <button
            className="primary-button small"
            onClick={onApply}
          >
            Track application <ArrowUpRight size={14} />
          </button>
        )}
      </div>
    </article>
  );
}

function Status({ status }) {
  const cls = status.toLowerCase().replaceAll(" ", "-");

  return (
    <span className={`status status-${cls}`}>
      {status}
    </span>
  );
}

function Applications({ applications }) {
  const [tab, setTab] = useState("All");

  const filtered = applications.filter(
    (a) => tab === "All" || a.status === tab
  );

  return (
    <>
      <PageHeading
        eyebrow="YOUR JOB SEARCH"
        title="My applications"
        description="Keep track of every opportunity and stay organised."
        action={
          <button className="primary-button">
            <Plus size={16} /> Add application
          </button>
        }
      />

      <div className="stats-grid app-stats">
        <StatCard
          icon={BriefcaseBusiness}
          label="Total applications"
          value={applications.length.toString()}
          change="Across your job search"
          tone="purple"
        />

        <StatCard
          icon={Clock3}
          label="In progress"
          value="2"
          change="Awaiting updates"
          tone="blue"
        />

        <StatCard
          icon={MessageCircle}
          label="Interviews"
          value="1"
          change="Prepare with AI"
          tone="green"
        />

        <StatCard
          icon={TrendingUp}
          label="Response rate"
          value="25%"
          change="Keep applying"
          tone="orange"
        />
      </div>

      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>Application tracker</h2>
            <p>Your recent applications and their current status.</p>
          </div>

          <button className="outline-button">
            <Filter size={14} /> Filter
          </button>
        </div>

        <div className="filter-tabs table-tabs">
          {["All", "Applied", "Under review", "Interview", "Rejected"].map((t) => (
            <button
              key={t}
              className={tab === t ? "selected" : ""}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="application-table">
          <div className="table-head">
            <span>ROLE & COMPANY</span>
            <span>DATE APPLIED</span>
            <span>STATUS</span>
            <span />
          </div>

          {filtered.map((a, i) => (
            <div className="table-row" key={i}>
              <div className="table-role">
                <div className={`company-dot dot-${i % 3}`}>
                  {a.company.slice(0, 1)}
                </div>

                <div>
                  <strong>{a.role}</strong>
                  <span>{a.company}</span>
                </div>
              </div>

              <span className="table-date">{a.date}</span>
              <Status status={a.status} />

              <button className="icon-button" aria-label="More options">
                <MoreHorizontal size={18} />
              </button>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="empty-state">
              No applications in this category yet.
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function CV({ cvName, fileRef, onFile, notify }) {
  return (
    <>
      <PageHeading
        eyebrow="YOUR PROFESSIONAL IDENTITY"
        title="CV & career profile"
        description="Give CareerPilot a clear picture of your experience and goals."
      />

      <div className="cv-layout">
        <section className="panel cv-upload-panel">
          <div className="panel-heading">
            <div>
              <h2>Your CV</h2>
              <p>Upload a PDF version of your latest CV.</p>
            </div>

            <FileText size={21} className="muted-icon" />
          </div>

          <button
            className="upload-zone"
            onClick={() => fileRef.current?.click()}
          >
            <div className="upload-icon">
              <UploadCloud size={25} />
            </div>

            <strong>
              {cvName || "Drop your CV here or browse files"}
            </strong>

            <span>PDF format · Maximum 10 MB</span>
            <span className="browse-label">Choose file</span>
          </button>

          {cvName && (
            <div className="uploaded-file">
              <FileText size={18} />

              <div>
                <strong>{cvName}</strong>
                <span>Selected for upload</span>
              </div>

              <CheckCircle2 size={18} className="done" />
            </div>
          )}

          <div className="privacy-note">
            <ShieldCheck size={17} />

            <span>
              <strong>Your data is private.</strong>
              Your CV will only be used to support your career recommendations.
            </span>
          </div>
        </section>

        <section className="panel profile-panel">
          <div className="panel-heading">
            <div>
              <h2>Career preferences</h2>
              <p>Tell us what kind of opportunity you're looking for.</p>
            </div>
          </div>

          <label className="field-label">
            Preferred job roles
            <input placeholder="e.g. Software Engineer, IT Support" />
          </label>

          <label className="field-label">
            Preferred locations
            <select defaultValue="Colombo">
              <option>Colombo</option>
              <option>Wattala</option>
              <option>Gampaha</option>
              <option>Remote – Sri Lanka</option>
              <option>Anywhere in Sri Lanka</option>
            </select>
          </label>

          <label className="field-label">
            Career level
            <select defaultValue="Internship / Fresher">
              <option>Internship / Fresher</option>
              <option>Entry-level</option>
              <option>Associate</option>
              <option>Experienced</option>
            </select>
          </label>

          <label className="field-label">
            Work preference
            <select defaultValue="Hybrid or Remote">
              <option>Hybrid or Remote</option>
              <option>On-site</option>
              <option>Remote</option>
              <option>Any</option>
            </select>
          </label>

          <button
            className="primary-button"
            onClick={() => notify("Preferences saved in this preview only")}
          >
            Save preferences <Check size={15} />
          </button>
        </section>
      </div>

      <section className="panel analysis-placeholder">
        <div className="analysis-icon">
          <WandSparkles size={21} />
        </div>

        <div>
          <h2>AI CV insights</h2>
          <p>
            Once the CV analysis engine is connected, you'll see your skills,
            experience summary, strengths and improvement suggestions here.
          </p>
        </div>

        <span className="coming-soon">COMING SOON</span>
      </section>
    </>
  );
}

function Interview({ notify }) {
  const topics = [
    {
      icon: BriefcaseBusiness,
      title: "Role-specific questions",
      desc: "Practise questions for your target job role.",
      tag: "PERSONALISED"
    },
    {
      icon: MessageCircle,
      title: "HR interview practice",
      desc: "Build confidence with common HR questions.",
      tag: "BEGINNER FRIENDLY"
    },
    {
      icon: Code2Icon,
      title: "Technical interview prep",
      desc: "Review concepts and explain your projects clearly.",
      tag: "TECHNICAL"
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="PREPARE WITH CONFIDENCE"
        title="Interview preparation"
        description="Practise your answers and get ready for your next opportunity."
      />

      <div className="interview-hero">
        <div>
          <div className="eyebrow light">
            YOUR NEXT INTERVIEW STARTS HERE
          </div>

          <h2>Turn preparation into confidence.</h2>

          <p>
            Build clear, structured answers and practise at your own pace
            with your AI interview coach.
          </p>

          <button
            className="hero-button"
            onClick={() => notify("Interview practice will be connected in a later phase")}
          >
            Start a practice session <ArrowRight size={15} />
          </button>
        </div>

        <div className="hero-art">
          <div className="hero-art-circle">
            <GraduationCap size={54} />
          </div>

          <div className="floating-card">
            <CheckCircle2 size={16} />
            You're making progress
          </div>
        </div>
      </div>

      <div className="section-title">
        <div>
          <h2>Choose a practice session</h2>
          <p>Pick an area you'd like to improve.</p>
        </div>
      </div>

      <div className="interview-grid">
        {topics.map(({ icon: Icon, title, desc, tag }) => (
          <button
            className="interview-card"
            key={title}
            onClick={() => notify(`${title} will be available when the AI coach is connected`)}
          >
            <div className="interview-card-icon">
              <Icon size={21} />
            </div>

            <span className="eyebrow">{tag}</span>
            <h3>{title}</h3>
            <p>{desc}</p>

            <span className="card-link">
              Explore practice <ArrowRight size={14} />
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function Code2Icon(props) {
  return <FileSearch {...props} />;
}


const careerAnalysisStyles = `
.analysis-summary-panel { margin: 22px 0; }
.analysis-mini-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin-top:18px; }
.analysis-mini-stats > div { padding:16px; border:1px solid #e8ebf1; border-radius:12px; display:flex; flex-direction:column; gap:5px; }
.analysis-mini-stats strong { font-size:25px; color:#172033; }
.analysis-mini-stats span,.career-facts span { font-size:12px; color:#667085; }
.career-facts { display:grid; gap:0; }
.career-facts > div { display:flex; justify-content:space-between; align-items:flex-start; gap:18px; padding:13px 0; border-bottom:1px solid #edf0f4; }
.career-facts > div:last-child { border-bottom:0; }
.career-facts strong { text-align:right; max-width:65%; font-size:13px; color:#172033; }
.analysis-tags { margin:8px 0 18px; }
.recommended-skills { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin:16px 0 20px; }
.recommended-skill { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:13px 15px; border:1px solid #e8ebf1; border-radius:11px; }
.recommended-skill span { display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; }
.recommended-skill small { color:#667085; font-size:11px; }
.analysis-skills-panel { margin:20px 0; }
@media(max-width:650px) { .analysis-mini-stats,.recommended-skills { grid-template-columns:1fr; } .career-facts > div { flex-direction:column; gap:5px; } .career-facts strong { max-width:100%; text-align:left; } }
`;

function CareerAnalysisStyle() {
  return <style>{careerAnalysisStyles}</style>;
}


export default App;
