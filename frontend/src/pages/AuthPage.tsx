import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bell, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import type { ChangeEvent, FormEvent } from "react";
import { errorMessage } from "../api";
import { useAuth } from "../auth";
import { Brand } from "../components";
import { bindMagneticHover, bindPointerParallax, EASE_EDITORIAL, gsap, revealClipElements, useEditorialMotion } from "../motion";
import type { RegistrationForm } from "../types";

export default function AuthPage({ register = false }: { register?: boolean }) {
  const { signIn, user, loading } = useAuth();
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement>(null);
  const showcaseRef = useRef<HTMLElement>(null);
  const [form, setForm] = useState<RegistrationForm>({ name: "", email: "", password: "", department: "", year: "First year" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/dashboard", { replace: true });
  }, [loading, user, navigate]);

  useEditorialMotion(
    ({ isFinePointer }) => {
      if (loading) return;
      const tl = gsap.timeline();
      tl.from(".auth-showcase .brand, .light-eyebrow", {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      })
        .add(revealClipElements(".showcase-content h1", { duration: 0.9 }), "-=0.35")
        .from(
          ".showcase-content > p, .showcase-mini, .showcase-footer",
          {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: EASE_EDITORIAL,
            clearProps: "transform,opacity"
          },
          "-=0.55"
        );

      const cleanups: Array<() => void> = [];
      if (isFinePointer && showcaseRef.current) {
        cleanups.push(
          bindPointerParallax(showcaseRef.current, [
            { target: ".showcase-mini", xRange: 14, yRange: 10, rotateRange: 1.2 },
            { target: ".showcase-deco", xRange: -22, yRange: -16, rotateRange: 12 }
          ])
        );
        const buttons = Array.from(pageRef.current?.querySelectorAll<HTMLElement>(".auth-submit") ?? []);
        cleanups.push(bindMagneticHover(buttons, 5));
      }
      return () => cleanups.forEach((fn) => fn());
    },
    pageRef,
    [loading]
  );

  useEditorialMotion(
    () => {
      if (loading) return;
      gsap.from(".auth-kicker, .auth-form-wrap h2, .auth-subtitle, .auth-form .field, .auth-submit, .auth-security", {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.055,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      });
    },
    pageRef,
    [register, loading]
  );

  const update = (key: keyof RegistrationForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: event.target.value });
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signIn(form, register ? "/auth/register" : "/auth/login");
      navigate("/dashboard", { replace: true });
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="screen-loading"><span className="spinner" /> Loading CampusHub…</div>;

  return (
    <div ref={pageRef} className="auth-page">
      <section ref={showcaseRef} className="auth-showcase">
        <Brand />
        <div className="showcase-content">
          <div className="eyebrow light-eyebrow"><span className="eyebrow-dot" /> A BETTER CAMPUS CONNECTION</div>
          <h1>Campus life,<br /><span>all in one place.</span></h1>
          <p>Your people, your updates, your campus. Find your place in the community.</p>
          <div className="showcase-cards"><div className="showcase-mini"><span className="mini-icon"><Users size={17} /></span><span><b>Your community</b><small>Stay in touch, stay involved</small></span><ArrowRight size={16} /></div><div className="showcase-mini"><span className="mini-icon mini-icon-accent"><Bell size={17} /></span><span><b>What's happening</b><small>Campus updates, in real time</small></span><span className="mini-dot" /></div></div>
        </div>
        <div className="showcase-footer"><span>BUILT FOR STUDENTS</span><span>CampusHub © {new Date().getFullYear()}</span></div>
        <span className="showcase-deco" aria-hidden="true"><Sparkles size={22} /></span>
      </section>
      <main className="auth-main">
        <div className="auth-switch">{register ? "Already part of the campus?" : "New to CampusHub?"}<Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create account"} <ArrowRight size={14} /></Link></div>
        <div className="auth-form-wrap">
          <span className="auth-kicker">{register ? "YOUR CAMPUS IS CALLING" : "WELCOME BACK"}</span>
          <h2>{register ? "Find your people." : "Good to have you back."}</h2>
          <p className="auth-subtitle">{register ? "Create your account and get connected." : "Sign in to pick up where you left off."}</p>
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={submit}>
            {register && <label className="field"><span>Full name</span><input placeholder="e.g. Alex Morgan" value={form.name} onChange={update("name")} maxLength={80} required autoComplete="name" /></label>}
            <label className="field"><span>College email</span><input type="email" placeholder="you@college.edu" value={form.email} onChange={update("email")} required autoComplete="email" /></label>
            {register && <><label className="field"><span>Department / course <em>optional</em></span><input placeholder="e.g. Computer Science" value={form.department} onChange={update("department")} maxLength={80} /></label><label className="field"><span>Year of study</span><select value={form.year} onChange={update("year")}><option>First year</option><option>Second year</option><option>Third year</option><option>Fourth year</option><option>Postgraduate</option></select></label></>}
            <label className="field"><span>Password</span><input type="password" placeholder={register ? "At least 8 characters" : "Enter your password"} value={form.password} onChange={update("password")} minLength={register ? 8 : undefined} required autoComplete={register ? "new-password" : "current-password"} /></label>
            <button className="button button-primary auth-submit" disabled={submitting}>{submitting ? "Please wait…" : register ? "Create my account" : "Sign in to CampusHub"} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-security"><ShieldCheck size={15} /> Your account is private and secure.</div>
        </div>
        <div className="auth-bottom"><span>Made for campus life <span>·</span> {new Date().getFullYear()}</span><span>STUDENT COMMUNITY</span></div>
      </main>
    </div>
  );
}
