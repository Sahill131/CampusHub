import { useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { ChangeEvent, FormEvent } from "react";
import { errorMessage, request } from "../api";
import { useAuthenticatedUser } from "../auth";
import { Avatar } from "../components";
import { bindMagneticHover, EASE_EDITORIAL, gsap, revealClipElements, useEditorialMotion } from "../motion";
import type { User } from "../types";

interface ProfileForm {
  name: string;
  department: string;
  year: string;
}

export default function Profile() {
  const { user, setUser } = useAuthenticatedUser();
  const pageRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<ProfileForm>({ name: user.name, department: user.department, year: user.year });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEditorialMotion(({ isFinePointer }) => {
    const tl = gsap.timeline();
    tl.add(revealClipElements(".page-title h1"))
      .from(".page-title p, .profile-card", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      }, "-=0.5")
      .from(".profile-avatar", {
        scale: 0.82,
        opacity: 0,
        duration: 0.55,
        ease: "back.out(1.6)",
        clearProps: "transform,opacity"
      }, "-=0.35")
      .from(".profile-identity > *, .profile-form .field, .save-btn", {
        y: 14,
        opacity: 0,
        duration: 0.5,
        stagger: 0.045,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      }, "-=0.35");

    if (isFinePointer) {
      const saveButtons = Array.from(pageRef.current?.querySelectorAll<HTMLElement>(".save-btn") ?? []);
      return bindMagneticHover(saveButtons, 4);
    }
  }, pageRef);

  const update = (key: keyof ProfileForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: event.target.value });
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    try {
      const { user: updated } = await request<{ user: User }>("/users/me", { method: "PATCH", body: JSON.stringify(form) });
      setUser(updated);
      setMessage("Your profile has been updated.");
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const currentUser = user;
  return (
    <div ref={pageRef} className="content-page">
      <div className="page-title"><div className="section-kicker">YOUR ACCOUNT</div><h1>My profile</h1><p>Manage your personal information and campus details.</p></div>
      <section className="profile-card">
        <div className="profile-cover"><div className="profile-avatar"><Avatar name={currentUser.name} /></div></div>
        <div className="profile-identity"><div><h2>{currentUser.name}</h2><p>{currentUser.email}</p></div><span className="role-pill">{currentUser.role === "admin" ? "Administrator" : currentUser.role === "faculty" ? "Faculty" : "Student"}</span></div>
        <form className="profile-form" onSubmit={submit}>
          <div className="form-section-label">PERSONAL DETAILS</div>
          {message && <div className="notice notice-success" role="status"><Check size={16} />{message}</div>}
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          <div className="form-grid">
            <label className="field"><span>Full name</span><input value={form.name} onChange={update("name")} required maxLength={80} /></label>
            <label className="field"><span>Email address</span><input value={currentUser.email} disabled /></label>
            <label className="field"><span>Department / course</span><input value={form.department} onChange={update("department")} maxLength={80} /></label>
            <label className="field"><span>Year of study</span><select value={form.year} onChange={update("year")}><option>First year</option><option>Second year</option><option>Third year</option><option>Fourth year</option><option>Postgraduate</option><option>Staff</option></select></label>
          </div>
          <button className="button button-primary save-btn" disabled={saving}>{saving ? "Saving…" : "Save changes"} <ArrowRight size={16} /></button>
        </form>
      </section>
    </div>
  );
}
