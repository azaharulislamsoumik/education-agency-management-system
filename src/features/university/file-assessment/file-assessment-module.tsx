"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Row = Record<string, unknown>;
type Student = Row & { id: string };
type University = Row & { id: string; university_name: string };
type Offer = Row & { id: string; university_id: string };
type ResultStatus = "Eligible" | "Partially Eligible" | "Not Eligible";
type AssessmentResult = {
  offer: Offer;
  university: University;
  status: ResultStatus;
  reasons: string[];
  warnings: string[];
};
type StudentForm = {
  passportNumber: string;
  surname: string;
  givenName: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  academicBackground: string;
  gpa: string;
  englishTest: string;
  englishScore: string;
  studyCountry: string;
  degree: string;
  intake: string;
  subject: string;
  studyGap: string;
  tuitionBudget: string;
  workExperience: string;
  scholarship: string;
};

const EMPTY_FORM: StudentForm = {
  passportNumber: "", surname: "", givenName: "", email: "", dateOfBirth: "",
  gender: "", nationality: "", academicBackground: "", gpa: "", englishTest: "",
  englishScore: "", studyCountry: "", degree: "", intake: "", subject: "",
  studyGap: "", tuitionBudget: "", workExperience: "", scholarship: "",
};

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-700";

const nationalityOptions = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Argentina",
  "Armenia", "Australia", "Austria", "Azerbaijan", "Bahrain", "Bangladesh",
  "Belarus", "Belgium", "Bhutan", "Bolivia", "Bosnia and Herzegovina",
  "Botswana", "Brazil", "Brunei", "Bulgaria", "Cambodia", "Cameroon",
  "Canada", "Chile", "China", "Colombia", "Croatia", "Cyprus",
  "Czech Republic", "Denmark", "Ecuador", "Egypt", "Estonia", "Ethiopia",
  "Finland", "France", "Georgia", "Germany", "Ghana", "Greece",
  "Hong Kong", "Hungary", "Iceland", "India", "Indonesia", "Iran",
  "Iraq", "Ireland", "Israel", "Italy", "Japan", "Jordan",
  "Kazakhstan", "Kenya", "Kuwait", "Kyrgyzstan", "Laos", "Latvia",
  "Lebanon", "Libya", "Lithuania", "Luxembourg", "Macau", "Malaysia",
  "Maldives", "Malta", "Mauritius", "Mexico", "Mongolia", "Montenegro",
  "Morocco", "Myanmar", "Nepal", "Netherlands", "New Zealand", "Nigeria",
  "North Macedonia", "Norway", "Oman", "Pakistan", "Palestine", "Panama",
  "Peru", "Philippines", "Poland", "Portugal", "Qatar", "Romania",
  "Russia", "Rwanda", "Saudi Arabia", "Serbia", "Singapore", "Slovakia",
  "Slovenia", "South Africa", "South Korea", "Spain", "Sri Lanka",
  "Sudan", "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan",
  "Tanzania", "Thailand", "Tunisia", "Turkey", "Turkmenistan", "Uganda",
  "Ukraine", "United Arab Emirates", "United Kingdom", "United States",
  "Uruguay", "Uzbekistan", "Venezuela", "Vietnam", "Yemen", "Zambia",
  "Zimbabwe"
];

const academicBackgroundOptions = [
  "SSC", "HSC", "O-Level", "A-Level", "High School", "Diploma",
  "Associate Degree", "Bachelor's", "Master's", "PhD"
];

const tuitionBudgetOptions = [
  "Below USD 5,000",
  "USD 5,000–10,000",
  "USD 10,000–15,000",
  "USD 15,000–20,000",
  "USD 20,000–30,000",
  "Above USD 30,000"
];

function valueOf(row: Row | null | undefined, keys: string[]): string {
  if (!row) return "";
  for (const key of keys) {
    const value = row[key];
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value)) return value.map(String).join(", ");
    if (typeof value === "object") continue;
    return String(value);
  }
  return "";
}

function listOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((v) => v.trim()).filter(Boolean);
  if (typeof value !== "string") return [];
  return value.split(/[\r\n;,|]+/).map((v) => v.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
}

function norm(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function matchesOption(options: string[], wanted: string): boolean {
  const q = norm(wanted);
  return !!q && options.some((option) => norm(option) === q || norm(option).includes(q) || q.includes(norm(option)));
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function studentToForm(student: Student, current: StudentForm): StudentForm {
  return {
    ...current,
    passportNumber: valueOf(student, ["passport_number", "passport_no"]) || current.passportNumber,
    surname: valueOf(student, ["surname", "last_name", "family_name"]) || current.surname,
    givenName: valueOf(student, ["given_name", "first_name", "forename"]) || current.givenName,
    email: valueOf(student, ["email"]) || current.email,
    dateOfBirth: valueOf(student, ["date_of_birth", "dob", "birth_date"]) || current.dateOfBirth,
    gender: valueOf(student, ["gender"]) || current.gender,
    nationality: valueOf(student, ["nationality", "country_of_citizenship", "citizenship"]) || current.nationality,
    academicBackground: valueOf(student, ["academic_background", "last_education", "education_level", "degree_level"]) || current.academicBackground,
    gpa: valueOf(student, ["gpa", "cgpa", "grade_point"]) || current.gpa,
    englishTest: valueOf(student, ["english_test", "english_proficiency_test", "language_test"]) || current.englishTest,
    englishScore: valueOf(student, ["english_score", "english_test_score", "ielts_score", "language_score"]) || current.englishScore,
    studyCountry: valueOf(student, ["preferred_study_country", "study_country", "preferred_country"]) || current.studyCountry,
    degree: valueOf(student, ["preferred_degree", "degree_level", "preferred_degree_level"]) || current.degree,
    intake: valueOf(student, ["preferred_intake", "intake"]) || current.intake,
    subject: valueOf(student, ["preferred_major", "preferred_subject", "program_name", "major"]) || current.subject,
    studyGap: valueOf(student, ["study_gap", "gap"]) || current.studyGap,
    tuitionBudget: valueOf(student, ["tuition_budget", "maximum_tuition_budget", "budget"]) || current.tuitionBudget,
    workExperience: valueOf(student, ["work_experience", "work_experience_years"]) || current.workExperience,
    scholarship: valueOf(student, ["scholarship_required", "scholarship"]) || current.scholarship,
  };
}

function assess(offer: Offer, university: University, form: StudentForm): AssessmentResult {
  const reasons: string[] = [];
  const warnings: string[] = [];
  let hardFail = false;

  const universityCountry = valueOf(university, ["country"]);
  const restrictedCountries = listOf(university.restricted_country ?? university.restricted_account_country);
  if (form.nationality && restrictedCountries.some((item) => norm(item) === norm(form.nationality))) {
    hardFail = true;
    warnings.push(`Student nationality (${form.nationality}) is listed as restricted.`);
  } else if (form.nationality && restrictedCountries.length) {
    reasons.push("Student nationality is not listed in the restricted-country field.");
  } else {
    warnings.push("Nationality restriction could not be fully verified.");
  }

  if (form.studyCountry) {
    if (universityCountry && norm(universityCountry) === norm(form.studyCountry)) reasons.push(`Study country matches: ${universityCountry}.`);
    else if (universityCountry) {
      hardFail = true;
      warnings.push(`Study country mismatch: this university is in ${universityCountry}.`);
    } else warnings.push("University country is missing; country match needs review.");
  } else warnings.push("Preferred study country was not provided.");

  const degrees = [...listOf(offer.degree), ...listOf(university.degree)];
  if (form.degree && degrees.length) {
    if (matchesOption(degrees, form.degree)) reasons.push("Requested degree matches the saved offer/university data.");
    else { hardFail = true; warnings.push(`Requested degree (${form.degree}) is not listed for this offer.`); }
  } else warnings.push("Degree information is incomplete.");

  const intakes = [...listOf(offer.intake), ...listOf(university.intake)];
  if (form.intake && intakes.length) {
    if (matchesOption(intakes, form.intake)) reasons.push("Requested intake matches the saved offer/university data.");
    else { hardFail = true; warnings.push(`Requested intake (${form.intake}) is not listed for this offer.`); }
  } else warnings.push("Intake information is incomplete.");

  const programs = listOf(offer.programs);
  if (form.subject && programs.length) {
    if (matchesOption(programs, form.subject)) reasons.push("Requested subject/program appears in the offer.");
    else warnings.push("Requested subject/program was not clearly found; manual review is required.");
  } else warnings.push("Program/subject match is not fully verified.");

  if (!form.academicBackground || !form.gpa) warnings.push("Academic background and GPA/CGPA need to be checked.");
  if (!form.englishTest || !form.englishScore) warnings.push("English test type and score need to be checked.");
  if (!valueOf(offer, ["requirements"])) warnings.push("No admission requirements are saved for this offer.");
  else warnings.push("Saved admission requirements need manual comparison with the student's documents.");
  if (form.tuitionBudget && !valueOf(offer, ["tuition_fees_details"])) warnings.push("Tuition fee details are missing, so budget fit cannot be confirmed.");
  if (form.scholarship && !valueOf(offer, ["scholarship_type"])) warnings.push("Scholarship/tuition type is not recorded.");

  const status: ResultStatus = hardFail ? "Not Eligible" : warnings.length ? "Partially Eligible" : "Eligible";
  return { offer, university, status, reasons, warnings };
}

function DetailCell({ title, value }: { title: string; value: string }) {
  const [open, setOpen] = useState(false);
  const items = listOf(value);
  return (
    <>
      <button type="button" disabled={!value} onClick={() => setOpen(true)} className="max-w-[190px] text-left disabled:cursor-default">
        {value ? <span className="block"><span className="line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-slate-700">{items.length ? items.slice(0, 2).join(" · ") : value}</span><span className="text-[10px] font-medium text-blue-600">View details</span></span> : <span className="text-slate-400">—</span>}
      </button>
      {open && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <div className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl">
          <div className="mb-4 flex items-center justify-between"><h3 className="font-bold text-slate-800">{title}</h3><button onClick={() => setOpen(false)} className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button></div>
          {items.length ? <ol className="space-y-2">{items.map((item, index) => <li key={`${item}-${index}`} className="flex gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><span className="font-bold text-blue-600">{index + 1}.</span><span className="whitespace-pre-wrap">{item}</span></li>)}</ol> : <p className="whitespace-pre-wrap text-sm text-slate-700">{value}</p>}
        </div>
      </div>}
    </>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", required = false, options }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; required?: boolean; options?: string[];
}) {
  return <label className="block"><span className={labelClass}>{label}{required && <span className="text-rose-500"> *</span>}</span>{options ? <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}><option value="">{placeholder || `Select ${label}`}</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select> : <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={inputClass} />}</label>;
}

export default function FileAssessmentModule() {
  const [form, setForm] = useState<StudentForm>(EMPTY_FORM);
  const [universities, setUniversities] = useState<University[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [runAssessment, setRunAssessment] = useState(false);
  const [activeTab, setActiveTab] = useState<ResultStatus>("Eligible");
  const [detailResult, setDetailResult] = useState<AssessmentResult | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const studyCountryOptions = useMemo(() => Array.from(new Set(universities.map((u) => valueOf(u, ["country"])).filter(Boolean))).sort(), [universities]);
  const degreeOptions = useMemo(() => Array.from(new Set(offers.flatMap((o) => listOf(o.degree)))).sort(), [offers]);
  const intakeOptions = useMemo(() => Array.from(new Set(offers.flatMap((o) => listOf(o.intake)))).sort(), [offers]);
  const programOptions = useMemo(() => Array.from(new Set(offers.flatMap((o) => listOf(o.programs)))).sort(), [offers]);

  const update = (key: keyof StudentForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setRunAssessment(false);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    const [universityResult, offerResult] = await Promise.all([
      supabase.from("universities").select("*").order("university_name", { ascending: true }),
      supabase.from("university_offers").select("*").order("created_at", { ascending: false }),
    ]);
    if (universityResult.error || offerResult.error) {
      setMessage({ type: "error", text: [universityResult.error?.message, offerResult.error?.message].filter(Boolean).join(" · ") });
    }
    setUniversities((universityResult.data || []) as University[]);
    setOffers((offerResult.data || []) as Offer[]);
    setLoading(false);
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  async function searchByPassport() {
    const passport = form.passportNumber.trim();
    if (!passport) {
      setMessage({ type: "error", text: "Passport Number লিখে Search করুন, অথবা Student Information manually পূরণ করুন।" });
      return;
    }
    setSearchingStudent(true);
    setMessage(null);
    const { data, error } = await supabase.from("students").select("*").eq("passport_number", passport).maybeSingle();
    setSearchingStudent(false);
    if (error) {
      setMessage({ type: "error", text: `Student search failed: ${error.message}` });
      return;
    }
    if (!data) {
      setMessage({ type: "error", text: "এই Passport Number দিয়ে কোনো Student পাওয়া যায়নি। আপনি Manual Entry চালিয়ে যেতে পারবেন।" });
      return;
    }
    setForm((current) => studentToForm(data as Student, current));
    setMessage({ type: "success", text: "Student found! Student Database থেকে পাওয়া তথ্য Field-গুলোতে বসানো হয়েছে। Assessment-এর আগে তথ্য Edit করতে পারবেন।" });
    setRunAssessment(false);
  }

  const results = useMemo(() => {
    if (!runAssessment) return [];
    const universityById = new Map(universities.map((university) => [university.id, university]));
    return offers.flatMap((offer) => {
      const university = universityById.get(offer.university_id);
      if (!university || (valueOf(offer, ["status"]) && norm(valueOf(offer, ["status"])) !== "open")) return [];
      return [assess(offer, university, form)];
    }).sort((a, b) => {
      const rank: Record<ResultStatus, number> = { Eligible: 0, "Partially Eligible": 1, "Not Eligible": 2 };
      return rank[a.status] - rank[b.status] || valueOf(a.university, ["university_name"]).localeCompare(valueOf(b.university, ["university_name"]));
    });
  }, [runAssessment, offers, universities, form]);

  const counts = useMemo(() => ({
    Eligible: results.filter((item) => item.status === "Eligible").length,
    "Partially Eligible": results.filter((item) => item.status === "Partially Eligible").length,
    "Not Eligible": results.filter((item) => item.status === "Not Eligible").length,
  }), [results]);
  const filteredResults = results.filter((item) => item.status === activeTab);
  const pageCount = Math.max(1, Math.ceil(filteredResults.length / pageSize));
  const paginatedResults = filteredResults.slice((page - 1) * pageSize, page * pageSize);

  function run() {
    if (!form.studyCountry || !form.degree || !form.intake) {
      setMessage({ type: "error", text: "Assessment চালানোর আগে Study Country, Degree এবং Intake পূরণ করুন।"});
      return;
    }
    setPage(1);
    setActiveTab("Eligible");
    setRunAssessment(true);
    setMessage(null);
  }

  function reset() {
    setForm(EMPTY_FORM);
    setRunAssessment(false);
    setActiveTab("Eligible");
    setPage(1);
    setMessage(null);
  }

  const statusStyle = (status: ResultStatus) => status === "Eligible" ? "bg-emerald-50 text-emerald-700" : status === "Not Eligible" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700";

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-xl font-bold text-slate-900">File Assessment</h1><p className="mt-1 text-sm text-slate-500">Find suitable universities by matching student details with saved university offers.</p></div>
        <button type="button" onClick={() => void loadData()} disabled={loading} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">↻ Refresh Data</button>
      </div>

      {message && <div className={`rounded-lg border px-4 py-3 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : message.type === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-blue-200 bg-blue-50 text-blue-800"}`}>{message.text}</div>}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0">
            <Field label="Passport Number (Optional)" value={form.passportNumber} onChange={(value) => update("passportNumber", value)} placeholder="Enter passport number" />
            <button type="button" onClick={() => void searchByPassport()} disabled={searchingStudent} className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">{searchingStudent ? "Searching..." : "⌕ Search Student"}</button>
          </div>
          <Field label="Surname" value={form.surname} onChange={(v) => update("surname", v)} />
          <Field label="Given Name" value={form.givenName} onChange={(v) => update("givenName", v)} />
          <Field label="Email" value={form.email} onChange={(v) => update("email", v)} type="email" />
          <Field label="Date of Birth" value={form.dateOfBirth} onChange={(v) => update("dateOfBirth", v)} type="date" />
          <Field label="Gender" value={form.gender} onChange={(v) => update("gender", v)} placeholder="Select Gender" options={["Male", "Female", "Other"]} />
          <Field label="Nationality" value={form.nationality} onChange={(v) => update("nationality", v)} placeholder="Select Nationality" options={nationalityOptions} />
          <Field label="Academic Background" value={form.academicBackground} onChange={(v) => update("academicBackground", v)} placeholder="Select Academic Background" options={academicBackgroundOptions} />
          <Field label="GPA / CGPA" value={form.gpa} onChange={(v) => update("gpa", v)} placeholder="e.g. 3.50" />
          <Field label="English Test" value={form.englishTest} onChange={(v) => update("englishTest", v)} placeholder="Select English Test" options={["IELTS", "IELTS Indicator", "TOEFL iBT", "PTE Academic", "Duolingo English Test", "LanguageCert", "Cambridge English", "Medium of Instruction (MOI)", "Not Taken"]} />
          <Field label="Test Score" value={form.englishScore} onChange={(v) => update("englishScore", v)} placeholder="e.g. 7.0" />
          <Field label="Preferred Study Country" value={form.studyCountry} onChange={(v) => update("studyCountry", v)} placeholder="Select Country" required options={studyCountryOptions} />
          <Field label="Degree" value={form.degree} onChange={(v) => update("degree", v)} placeholder="Select Degree" required options={degreeOptions} />
          <Field label="Intake" value={form.intake} onChange={(v) => update("intake", v)} placeholder="Select Intake" required options={intakeOptions} />
          <Field label="Subject / Program" value={form.subject} onChange={(v) => update("subject", v)} placeholder="Select Program" options={programOptions} />
          <Field label="Study Gap" value={form.studyGap} onChange={(v) => update("studyGap", v)} placeholder="Select Study Gap" options={["No Gap", "1 Year", "2 Years", "3 Years", "4 Years", "5+ Years"]} />
          <Field label="Maximum Tuition Budget" value={form.tuitionBudget} onChange={(v) => update("tuitionBudget", v)} placeholder="Select Maximum Tuition Budget" options={tuitionBudgetOptions} />
          <Field label="Scholarship Requirement" value={form.scholarship} onChange={(v) => update("scholarship", v)} placeholder="Select Requirement" options={["Required", "Not Required", "Preferred"]} />
          <Field label="Work Experience" value={form.workExperience} onChange={(v) => update("workExperience", v)} placeholder="e.g. 2 years / Optional" />
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" disabled={loading} onClick={run} className="rounded-lg bg-blue-600 px-7 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50">⌕  Find Eligible Universities</button>
        <button type="button" onClick={reset} className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Reset</button>
      </div>

      {runAssessment && <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">4</span><h2 className="font-bold text-slate-900">Assessment Results</h2></div><p className="mt-1 text-xs text-slate-500">Total: {results.length} matching open offers found</p></div>
          <button onClick={() => void loadData()} className="text-xs font-semibold text-blue-700 hover:underline">Refresh university & offer data</button>
        </div>
        <div className="flex flex-wrap gap-1 border-b border-slate-200 px-3 pt-3">
          {(["Eligible", "Partially Eligible", "Not Eligible"] as ResultStatus[]).map((tab) => <button key={tab} onClick={() => { setActiveTab(tab); setPage(1); }} className={`rounded-t-lg border px-4 py-2.5 text-xs font-bold ${activeTab === tab ? tab === "Eligible" ? "border-emerald-200 bg-emerald-600 text-white" : tab === "Not Eligible" ? "border-rose-200 bg-rose-600 text-white" : "border-amber-200 bg-amber-500 text-white" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>{tab} ({counts[tab]})</button>)}
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1500px] border-collapse text-left text-sm">
            <thead className="bg-slate-100"><tr>{["S.N.", "University Name", "Province", "Intake", "Degree", "TeachingType", "Duration", "Programs", "Scholarship/Tuition Types", "Tuition Fees Details", "Requirements", "Status", "Deadline", "Actions"].map((column) => <th key={column} className="whitespace-nowrap border-b border-r border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 last:border-r-0">{column}</th>)}</tr></thead>
            <tbody>
              {paginatedResults.map((item, index) => <tr key={item.offer.id} className="align-top transition hover:bg-blue-50/40">
                <td className="border-b border-r border-slate-100 px-3 py-3 text-xs text-slate-500">{(page - 1) * pageSize + index + 1}</td>
                <td className="w-[220px] max-w-[260px] border-b border-r border-slate-100 px-3 py-3 font-semibold text-slate-800"><span className="block whitespace-normal break-words">{item.university.university_name || "University not found"}</span></td>
                <td className="border-b border-r border-slate-100 px-3 py-3 text-sm text-slate-600">{valueOf(item.offer, ["province"]) || valueOf(item.university, ["province"]) || "—"}</td>
                <td className="border-b border-r border-slate-100 px-3 py-3 text-sm text-slate-600">{valueOf(item.offer, ["intake"]) || "—"}</td>
                <td className="border-b border-r border-slate-100 px-3 py-3 text-sm font-medium text-slate-700">{valueOf(item.offer, ["degree"]) || "—"}</td>
                <td className="border-b border-r border-slate-100 px-3 py-3 text-sm text-slate-600">{valueOf(item.offer, ["teaching_type"]) || "—"}</td>
                <td className="border-b border-r border-slate-100 px-3 py-3 text-sm text-slate-600">{valueOf(item.offer, ["duration"]) || "—"}</td>
                <td className="border-b border-r border-slate-100 px-3 py-3"><DetailCell title="Programs" value={valueOf(item.offer, ["programs"])} /></td>
                <td className="border-b border-r border-slate-100 px-3 py-3"><DetailCell title="Scholarship/Tuition Types" value={[valueOf(item.offer, ["scholarship_type"]), valueOf(item.offer, ["tuition_fee_type"])].filter(Boolean).join("\n")} /></td>
                <td className="border-b border-r border-slate-100 px-3 py-3"><DetailCell title="Tuition Fees Details" value={valueOf(item.offer, ["tuition_fees_details"])} /></td>
                <td className="border-b border-r border-slate-100 px-3 py-3"><DetailCell title="Requirements" value={valueOf(item.offer, ["requirements"])} /></td>
                <td className="border-b border-r border-slate-100 px-3 py-3"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${item.status === "Eligible" ? "bg-emerald-50 text-emerald-700" : item.status === "Not Eligible" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{item.status}</span></td>
                <td className="whitespace-nowrap border-b border-r border-slate-100 px-3 py-3 text-sm text-slate-600">{formatDate(valueOf(item.offer, ["deadline"]))}</td>
                <td className="border-b border-slate-100 px-3 py-3"><button type="button" onClick={() => setDetailResult(item)} className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100">View</button></td>
              </tr>)}
              {!paginatedResults.length && <tr><td colSpan={14} className="px-4 py-12 text-center text-sm text-slate-400">এই ক্যাটাগরিতে কোনো University পাওয়া যায়নি।</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Showing {filteredResults.length ? (page - 1) * pageSize + 1 : 0} to {Math.min(page * pageSize, filteredResults.length)} of {filteredResults.length} entries</span>
          <div className="flex items-center gap-2"><button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button><span className="rounded-md bg-blue-600 px-3 py-1.5 font-bold text-white">{page} / {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button></div>
        </div>
        <p className="px-4 pb-4 text-[11px] leading-5 text-slate-400">Assessment is preliminary. Saved offer values are displayed as-is and are not edited here. Admission requirements, GPA, English scores, tuition budget and document validity must be verified manually before advising the student.</p>
      </section>}

      {detailResult && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailResult(null); }}>
        <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl">
          <div className="mb-4 flex items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">{detailResult.university.university_name}</h3><p className="text-xs text-slate-500">Assessment explanation</p></div><button onClick={() => setDetailResult(null)} className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button></div>
          <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${statusStyle(detailResult.status)}`}>{detailResult.status}</span>
          <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><h4 className="mb-2 text-xs font-bold uppercase text-emerald-700">Matched</h4>{detailResult.reasons.length ? detailResult.reasons.map((reason, i) => <p key={i} className="mb-2 text-sm text-slate-700">✓ {reason}</p>) : <p className="text-sm text-slate-400">No confirmed matches.</p>}</div><div><h4 className="mb-2 text-xs font-bold uppercase text-amber-700">Needs Review</h4>{detailResult.warnings.length ? detailResult.warnings.map((warning, i) => <p key={i} className="mb-2 text-sm text-slate-700">! {warning}</p>) : <p className="text-sm text-slate-400">No outstanding review items.</p>}</div></div>
          <div className="mt-4 border-t border-slate-100 pt-4"><h4 className="mb-2 text-sm font-bold text-slate-800">Saved Offer Information</h4><dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">{[["Province", valueOf(detailResult.offer, ["province"])], ["Intake", valueOf(detailResult.offer, ["intake"])], ["Degree", valueOf(detailResult.offer, ["degree"])], ["Teaching Type", valueOf(detailResult.offer, ["teaching_type"])], ["Duration", valueOf(detailResult.offer, ["duration"])], ["Status", valueOf(detailResult.offer, ["status"])], ["Deadline", formatDate(valueOf(detailResult.offer, ["deadline"]))]].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="font-medium text-slate-700">{value || "—"}</dd></div>)}</dl></div>
          <div className="mt-5 flex justify-end"><button onClick={() => setDetailResult(null)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Close</button></div>
        </div>
      </div>}
    </div>
  );
}
