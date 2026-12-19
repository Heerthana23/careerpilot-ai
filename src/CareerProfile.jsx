import React, { useEffect, useState } from "react";
import { Check, ChevronRight, CircleUserRound, GraduationCap, MapPin, RotateCcw, Save, Sparkles, Target, Wrench } from "lucide-react";

const STORAGE_KEY = "careerpilot_profile";

const emptyProfile = {
  fullName: "",
  education: "",
  specialization: "",
  location: "Sri Lanka",
  skills: "",
  interests: "",
  careerGoal: "Software Engineering",
  experience: "Student / Beginner",
  about: "",
};

const goalOptions = [
  "Software Engineering", "Full Stack Development", "Frontend Development",
  "Backend Development", "Data Analysis", "Artificial Intelligence / Machine Learning",
  "Cybersecurity", "Networking / Infrastructure", "Cloud Engineering / DevOps",
  "Quality Assurance", "UI / UX Design", "Other",
];
const experienceOptions = [
  "Student / Beginner", "Academic Project Experience", "Internship Experience",
  "Less than 1 year", "1–2 years", "More than 2 years",
];

function ProfileField({ label, name, value, onChange, placeholder, type = "text", icon: Icon }) {
  return (
    <label className="cp-field">
      <span>{label}</span>
      <div className="cp-input-wrap">
        {Icon && <Icon size={16} aria-hidden="true" />}
        <input id={name} name={name} type={type} value={value || ""} onChange={onChange} placeholder={placeholder} />
      </div>
    </label>
  );
}

function ProfileSelect({ label, name, value, onChange, options }) {
  return (
    <label className="cp-field">
      <span>{label}</span>
      <select id={name} name={name} value={value || options[0]} onChange={onChange}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function ProfileTextArea({ label, name, value, onChange, placeholder, hint }) {
  return (
    <label className="cp-field cp-field-full">
      <span>{label}</span>
      <textarea id={name} name={name} value={value || ""} onChange={onChange} placeholder={placeholder} rows={4} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export default function CareerProfile() {
  const [profile, setProfile] = useState(emptyProfile);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setProfile({ ...emptyProfile, ...(parsed && typeof parsed === "object" ? parsed : {}) });
      }
    } catch (loadError) {
      console.error("Could not load career profile:", loadError);
      setError("We couldn't load your saved profile. You can still edit and save it.");
    }
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
    setSaved(false);
    setError("");
  };

  const handleSave = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      setSaved(true);
      setError("");
      window.dispatchEvent(new Event("careerpilot-profile-updated"));
    } catch (saveError) {
      console.error("Could not save career profile:", saveError);
      setSaved(false);
      setError("Your profile couldn't be saved. Check your browser storage settings and try again.");
    }
  };

  const handleReset = () => {
    if (!window.confirm("Are you sure you want to clear your career profile?")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      setProfile(emptyProfile);
      setSaved(false);
      setError("");
      window.dispatchEvent(new Event("careerpilot-profile-updated"));
    } catch (resetError) {
      console.error("Could not clear career profile:", resetError);
      setError("We couldn't clear the saved profile. Please try again.");
    }
  };

  const filledFields = [profile.fullName, profile.education, profile.specialization, profile.location, profile.skills, profile.interests, profile.careerGoal, profile.experience, profile.about].filter((value) => String(value || "").trim()).length;
  const completion = Math.round((filledFields / 9) * 100);

  return (
    <div className="cp-page">
      <div className="cp-heading">
        <div>
          <div className="cp-eyebrow"><Sparkles size={14} /> YOUR CAREER JOURNEY</div>
          <h1>Career profile</h1>
          <p>Build a profile that helps CareerPilot understand your skills, interests and next career move.</p>
        </div>
        <div className="cp-progress-card">
          <div className="cp-progress-top"><span>Profile completion</span><strong>{completion}%</strong></div>
          <div className="cp-progress-track"><span style={{ width: `${completion}%` }} /></div>
          <small>{completion === 100 ? "All profile sections filled" : "Add details to improve your recommendations"}</small>
        </div>
      </div>

      {error && <div className="cp-alert cp-alert-error" role="alert">{error}</div>}
      {saved && <div className="cp-alert cp-alert-success" role="status"><Check size={17} /> Your career profile has been saved.</div>}

      <form className="cp-form" onSubmit={handleSave}>
        <section className="cp-section">
          <div className="cp-section-heading">
            <div className="cp-section-icon"><CircleUserRound size={19} /></div>
            <div><h2>Personal information</h2><p>Start with the basics and your education background.</p></div>
          </div>
          <div className="cp-fields-grid">
            <ProfileField label="Full name" name="fullName" value={profile.fullName} onChange={handleChange} placeholder="Enter your full name" icon={CircleUserRound} />
            <ProfileField label="Location" name="location" value={profile.location} onChange={handleChange} placeholder="e.g. Wattala, Sri Lanka" icon={MapPin} />
            <ProfileField label="Education" name="education" value={profile.education} onChange={handleChange} placeholder="e.g. BSc in Information Technology" icon={GraduationCap} />
            <ProfileField label="Specialization" name="specialization" value={profile.specialization} onChange={handleChange} placeholder="e.g. Networking and Mobile Computing" icon={Target} />
          </div>
        </section>

        <section className="cp-section">
          <div className="cp-section-heading">
            <div className="cp-section-icon"><Wrench size={19} /></div>
            <div><h2>Skills and interests</h2><p>List what you know today. You can always update this as you learn.</p></div>
          </div>
          <div className="cp-fields-grid">
            <ProfileTextArea label="Technical skills" name="skills" value={profile.skills} onChange={handleChange} placeholder="Python, JavaScript, React, SQL, Git, Networking..." hint="Separate skills with commas." />
            <ProfileTextArea label="Interests" name="interests" value={profile.interests} onChange={handleChange} placeholder="Software development, cybersecurity, cloud computing..." hint="Add the areas you enjoy or want to explore." />
            <ProfileSelect label="Experience level" name="experience" value={profile.experience} onChange={handleChange} options={experienceOptions} />
          </div>
        </section>

        <section className="cp-section">
          <div className="cp-section-heading">
            <div className="cp-section-icon"><Target size={19} /></div>
            <div><h2>Career goals</h2><p>Choose a direction so recommendations can be more relevant.</p></div>
          </div>
          <div className="cp-fields-grid">
            <ProfileSelect label="Primary career goal" name="careerGoal" value={profile.careerGoal} onChange={handleChange} options={goalOptions} />
            <ProfileTextArea label="Tell us more about your goals" name="about" value={profile.about} onChange={handleChange} placeholder="Describe the roles you are aiming for, what you want to learn, or the kind of work you enjoy..." hint="A few sentences are enough." />
          </div>
        </section>

        <div className="cp-form-actions">
          <button type="button" className="cp-reset-button" onClick={handleReset}><RotateCcw size={15} /> Clear profile</button>
          <button type="submit" className="cp-save-button"><Save size={16} /> Save career profile <ChevronRight size={16} /></button>
        </div>
      </form>
      <p className="cp-privacy-note">Your profile is saved in this browser on this device.</p>
    </div>
  );
}
