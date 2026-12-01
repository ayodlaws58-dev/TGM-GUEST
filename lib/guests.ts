import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type GuestStatus = "pending_approval" | "checked_in" | "checked_out";
export type CheckoutMethod = "self" | "assisted";
export type VisitorReportPeriod = "daily" | "weekly" | "monthly";

export const VISIT_PURPOSES = ["Meeting", "Interview", "Delivery", "Client visit", "Vendor visit", "Other"] as const;

export type Guest = {
  id: string;
  owner_id?: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string;
  host_name: string;
  host_id: string | null;
  purpose: string;
  status: GuestStatus;
  checked_in_at: string | null;
  checked_out_at: string | null;
  checkout_method?: CheckoutMethod | null;
  host_notified_at: string | null;
  host_response?: HostResponse | null;
  host_response_note?: string | null;
  host_response_at?: string | null;
  created_at: string;
};

export type HostResponse = "coming" | "come_in" | "delayed" | "unavailable";

export const HOST_RESPONSE_LABELS: Record<HostResponse, string> = {
  coming: "Coming now",
  come_in: "Send them in",
  delayed: "Needs a few minutes",
  unavailable: "Can't meet",
};

export type NewGuest = {
  first_name: string;
  middle_name: string;
  last_name: string;
  email: string;
  phone: string;
  company: string;
  host_name: string;
  purpose: string;
};
export type EmployeeHost = { id: string; name: string; email: string; created_at: string };
export type ReceptionWorkspace = { company_name: string; reception_token: string; owner_id: string; role: "admin" | "reception" | "super_admin" | "developer" };
export type ReceptionMember = { user_id: string; email: string; created_at: string };
export type HostMessage = { id: string; host_id: string; host_name: string; message_type: "not_available" | "busy" | "need_time"; message: string; status: "pending" | "approved" | "rejected"; created_at: string };

const STORAGE_KEY = "tgm-check-in-visits";
const WORKSPACE_KEY = "tgm-check-in-workspace";
const HOSTS_KEY = "tgm-check-in-hosts";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

let supabaseClient: SupabaseClient | null = null;

export function getSupabase() {
  if (!hasSupabaseConfig) return null;
  if (!supabaseClient && supabaseUrl && supabaseAnonKey) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseClient;
}

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

const demoGuests: Guest[] = [
  {
    id: "4c177761-7988-48b1-95a1-0d913a8c21f3",
    name: "Olivia Rhye",
    email: "olivia@untitledui.com",
    phone: null,
    company: "Untitled UI",
    host_name: "Alex Smith",
    host_id: "demo-host-alex",
    purpose: "Project meeting",
    status: "checked_in",
    checked_in_at: minutesAgo(52),
    checked_out_at: null,
    host_notified_at: minutesAgo(51),
    host_response: "coming",
    host_response_note: null,
    host_response_at: minutesAgo(50),
    created_at: minutesAgo(52),
  },
  {
    id: "4c177761-7988-48b1-95a1-0d913a8c21f4",
    name: "Phoenix Baker",
    email: "phoenix@acme.com",
    phone: null,
    company: "Acme Inc.",
    host_name: "Jordan Lee",
    host_id: "demo-host-jordan",
    purpose: "Interview",
    status: "checked_in",
    checked_in_at: minutesAgo(39),
    checked_out_at: null,
    host_notified_at: minutesAgo(38),
    host_response: "delayed",
    host_response_note: "In a call, down in 10 minutes",
    host_response_at: minutesAgo(37),
    created_at: minutesAgo(39),
  },
  {
    id: "4c177761-7988-48b1-95a1-0d913a8c21f5",
    name: "Lana Steiner",
    email: "lana@circooles.com",
    phone: null,
    company: "Circooles",
    host_name: "Alex Smith",
    host_id: "demo-host-alex",
    purpose: "Client meeting",
    status: "checked_in",
    checked_in_at: minutesAgo(23),
    checked_out_at: null,
    host_notified_at: null,
    created_at: minutesAgo(23),
  },
  {
    id: "4c177761-7988-48b1-95a1-0d913a8c21f6",
    name: "Demi Wilkinson",
    email: "demi@layers.com",
    phone: null,
    company: "Layers",
    host_name: "Sam Rivera",
    host_id: "demo-host-sam",
    purpose: "Delivery",
    status: "checked_out",
    checked_in_at: minutesAgo(46),
    checked_out_at: minutesAgo(35),
    checkout_method: "self",
    host_notified_at: null,
    created_at: minutesAgo(46),
  },
  {
    id: "4c177761-7988-48b1-95a1-0d913a8c21f7",
    name: "Candice Wu",
    email: "candice@catalog.com",
    phone: null,
    company: "Catalog",
    host_name: "Morgan Chen",
    host_id: "demo-host-morgan",
    purpose: "Vendor meeting",
    status: "checked_out",
    checked_in_at: minutesAgo(34),
    checked_out_at: minutesAgo(21),
    checkout_method: "assisted",
    host_notified_at: null,
    created_at: minutesAgo(34),
  },
];

const demoHosts: EmployeeHost[] = [
  { id: "demo-host-alex", name: "Alex Smith", email: "alex@example.invalid", created_at: minutesAgo(500) },
  { id: "demo-host-jordan", name: "Jordan Lee", email: "jordan@example.invalid", created_at: minutesAgo(500) },
  { id: "demo-host-sam", name: "Sam Rivera", email: "sam@example.invalid", created_at: minutesAgo(500) },
  { id: "demo-host-morgan", name: "Morgan Chen", email: "morgan@example.invalid", created_at: minutesAgo(500) },
];

function getReportRange(period: VisitorReportPeriod) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "weekly") start.setDate(start.getDate() - start.getDay());
  if (period === "monthly") start.setDate(1);
  const end = new Date(start);
  if (period === "daily") end.setDate(end.getDate() + 1);
  if (period === "weekly") end.setDate(end.getDate() + 7);
  if (period === "monthly") end.setMonth(end.getMonth() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

function loadLocalGuests(): Guest[] {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const guests: unknown = JSON.parse(stored);
    if (!Array.isArray(guests)) throw new Error("Saved visitor list has an invalid format.");
    return guests as Guest[];
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demoGuests));
  return demoGuests;
}

function saveLocalGuests(guests: Guest[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
}

// Company the signed-in user is working in. Row-level security already blocks other companies, but a
// person can legitimately belong to two (their own company plus another's reception desk), so every
// dashboard list is narrowed to one company. Platform admins keep the all-companies view.
let scopeCache: { userId: string; ownerId: string | null } | null = null;

async function companyScope(client: NonNullable<ReturnType<typeof getSupabase>>): Promise<string | null> {
  const userId = (await client.auth.getSession()).data.session?.user.id;
  if (!userId) return null;
  if (scopeCache?.userId === userId) return scopeCache.ownerId;
  const workspace = await getReceptionWorkspace();
  const ownerId = workspace.role === "admin" || workspace.role === "reception" ? workspace.owner_id : null;
  scopeCache = { userId, ownerId };
  return ownerId;
}

export async function listGuests(period: VisitorReportPeriod = "daily"): Promise<Guest[]> {
  const client = getSupabase();
  const { start, end } = getReportRange(period);
  if (!client) {
    return loadLocalGuests()
      .filter((guest) => guest.created_at >= start && guest.created_at < end)
      .map((guest) => ({ ...guest, phone: guest.phone ?? null }))
      .sort((first, second) => second.created_at.localeCompare(first.created_at));
  }

  const ownerId = await companyScope(client);
  let request = client
    .from("guests")
    .select("id, owner_id, name, email, phone, company, host_name, host_id, purpose, status, checked_in_at, checked_out_at, checkout_method, host_notified_at, host_response, host_response_note, host_response_at, created_at")
    .gte("created_at", start)
    .lt("created_at", end);
  if (ownerId) request = request.eq("owner_id", ownerId);
  const { data, error } = await request.order("created_at", { ascending: false });

  if (error) throw error;
  return data as Guest[];
}

// Every visitor created in [start, end), oldest first. Used by the Past reports page.
export async function listGuestsInRange(start: string, end: string): Promise<Guest[]> {
  const client = getSupabase();
  if (!client) {
    return loadLocalGuests()
      .filter((guest) => guest.created_at >= start && guest.created_at < end)
      .map((guest) => ({ ...guest, phone: guest.phone ?? null }))
      .sort((first, second) => first.created_at.localeCompare(second.created_at));
  }

  // Page through the results: Supabase returns at most 1000 rows per request.
  const pageSize = 1000;
  const guests: Guest[] = [];
  const ownerId = await companyScope(client);
  for (let from = 0; ; from += pageSize) {
    let request = client
      .from("guests")
      .select("id, name, email, phone, company, host_name, host_id, purpose, status, checked_in_at, checked_out_at, checkout_method, host_notified_at, host_response, host_response_note, host_response_at, created_at")
      .gte("created_at", start)
      .lt("created_at", end);
    if (ownerId) request = request.eq("owner_id", ownerId);
    const { data, error } = await request
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    guests.push(...(data as Guest[]));
    if (data.length < pageSize) break;
  }
  return guests;
}

export async function addGuest(input: NewGuest, receptionToken: string): Promise<void> {
  // Reception staff are signed in, so their session authorises the request instead of a CAPTCHA.
  const session = (await getSupabase()?.auth.getSession())?.data.session;
  const registered = await registerVisitor(receptionToken, input, { accessToken: session?.access_token });
  if (!registered) throw new Error("Unable to add visitor: the reception QR code is invalid.");
}

export async function setGuestStatus(id: string, status: GuestStatus, demoCheckoutMethod: CheckoutMethod = "assisted"): Promise<void> {
  const checked_in_at = status === "checked_in" ? new Date().toISOString() : undefined;
  const checked_out_at = status === "checked_out" ? new Date().toISOString() : null;
  const client = getSupabase();
  if (client) {
    const { error } = await client
      .from("guests")
      .update({ status, checked_in_at, checked_out_at })
      .eq("id", id);
    if (error) throw error;
    return;
  }

  const guests = loadLocalGuests().map((guest) =>
    guest.id === id
      ? { ...guest, status, checked_in_at: checked_in_at ?? guest.checked_in_at, checked_out_at, checkout_method: status === "checked_out" ? demoCheckoutMethod : null }
      : guest,
  );
  saveLocalGuests(guests);
}

export async function getReceptionWorkspace(): Promise<ReceptionWorkspace> {
  const client = getSupabase();
  if (client) {
    const { data, error } = await client.rpc("get_my_reception_access");
    if (error) throw error;
    const workspace = data?.[0] as ReceptionWorkspace | undefined;
    if (!workspace) throw new Error("This account does not have access to a reception workspace.");
    return workspace;
  }

  const stored = window.localStorage.getItem(WORKSPACE_KEY);
  if (stored) {
    const workspace: unknown = JSON.parse(stored);
    if (
      typeof workspace !== "object"
      || workspace === null
      || !("company_name" in workspace)
      || !("reception_token" in workspace)
      || typeof workspace.company_name !== "string"
      || typeof workspace.reception_token !== "string"
    ) {
      throw new Error("Saved company workspace has an invalid format.");
    }
    return { company_name: workspace.company_name, reception_token: workspace.reception_token, owner_id: "demo-owner", role: "admin" };
  }

  const workspace = { company_name: "Tomorrow Studio", reception_token: crypto.randomUUID() };
  window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
  return { ...workspace, owner_id: "demo-owner", role: "admin" };
}

export async function updateCompanyName(name: string): Promise<void> {
  const client = getSupabase();
  if (client) {
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sign in to update your company name.");
    const { error } = await client
      .from("workspaces")
      .update({ company_name: name })
      .eq("owner_id", userData.user.id);
    if (error) throw error;
    return;
  }

  const workspace = await getReceptionWorkspace();
  window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify({ ...workspace, company_name: name }));
}

export type RegisterVisitorAuth = { turnstileToken?: string | null; accessToken?: string };

export async function registerVisitor(
  receptionToken: string,
  input: NewGuest,
  auth: RegisterVisitorAuth = {},
): Promise<(Pick<Guest, "name" | "company" | "host_name" | "status" | "checked_in_at"> & { visit_token: string }) | null> {
  const client = getSupabase();
  if (client) {
    // Registration goes through the server so the CAPTCHA (or staff session) is verified before anything is saved.
    const response = await fetch("/api/visitors/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(auth.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : {}),
      },
      body: JSON.stringify({ ...input, reception_token: receptionToken, turnstile_token: auth.turnstileToken ?? null }),
    });
    if (response.status === 404) return null;
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new Error(result.error || "Unable to check you in. Please ask the front desk for help.");
    return result as unknown as Pick<Guest, "name" | "company" | "host_name" | "status" | "checked_in_at"> & { visit_token: string };
  }

  const workspace = await getReceptionWorkspace();
  if (workspace.reception_token !== receptionToken) return null;
  const host = loadLocalHosts().find((item) => item.name.toLowerCase() === input.host_name.toLowerCase());
  if (!host) throw new Error("That employee is no longer in the host directory. Please select another host.");
  const created_at = new Date().toISOString();
  const guests = loadLocalGuests();
  const name = [input.first_name, input.middle_name, input.last_name].filter(Boolean).join(" ");
  const guest: Guest = {
    name,
    email: input.email || null,
    phone: input.phone,
    company: input.company,
    purpose: input.purpose,
    host_name: host.name,
    host_id: host.id,
    id: crypto.randomUUID(),
    status: "pending_approval",
    checked_in_at: null,
    checked_out_at: null,
    host_notified_at: null,
    created_at,
  };
  saveLocalGuests([guest, ...guests]);
  return {
    name: guest.name,
    company: guest.company,
    host_name: guest.host_name,
    status: guest.status,
    checked_in_at: guest.checked_in_at,
    visit_token: guest.id,
  };
}

export type VisitStatus = Pick<Guest, "name" | "company" | "host_name" | "status" | "checked_in_at" | "checked_out_at"> & { company_name: string; logo_url?: string | null };

export async function getVisitStatus(visitToken: string): Promise<VisitStatus | null> {
  const client = getSupabase();
  if (client) {
    const { data, error } = await client.rpc("get_visit_status", { visit_token: visitToken });
    if (error) throw error;
    return (data?.[0] as VisitStatus | undefined) ?? null;
  }
  const guest = loadLocalGuests().find((item) => item.id === visitToken);
  if (!guest) return null;
  return {
    name: guest.name,
    company: guest.company,
    host_name: guest.host_name,
    status: guest.status,
    checked_in_at: guest.checked_in_at,
    checked_out_at: guest.checked_out_at,
    company_name: (await getReceptionWorkspace()).company_name,
  };
}

export async function checkoutVisit(visitToken: string): Promise<boolean> {
  const client = getSupabase();
  if (client) {
    const { data, error } = await client.rpc("checkout_visit", { visit_token: visitToken });
    if (error) throw error;
    return data === true;
  }
  const guest = loadLocalGuests().find((item) => item.id === visitToken);
  if (!guest || guest.status !== "checked_in") return false;
  await setGuestStatus(visitToken, "checked_out", "self");
  return true;
}

function loadLocalHosts(): EmployeeHost[] {
  const stored = window.localStorage.getItem(HOSTS_KEY);
  if (!stored) {
    window.localStorage.setItem(HOSTS_KEY, JSON.stringify(demoHosts));
    return demoHosts;
  }
  const hosts: unknown = JSON.parse(stored);
  if (!Array.isArray(hosts)) throw new Error("Saved employee directory has an invalid format.");
  return hosts as EmployeeHost[];
}

export async function listEmployeeHosts(): Promise<EmployeeHost[]> {
  const client = getSupabase();
  if (!client) return loadLocalHosts();
  const ownerId = await companyScope(client);
  let request = client
    .from("employee_hosts")
    .select("id, name, email, created_at")
    .eq("active", true);
  if (ownerId) request = request.eq("owner_id", ownerId);
  const { data, error } = await request.order("name");
  if (error) throw error;
  return data as EmployeeHost[];
}

export async function listReceptionHosts(receptionToken: string): Promise<string[]> {
  const client = getSupabase();
  if (client) {
    const { data, error } = await client.rpc("get_reception_hosts_by_qr", {
      reception_token: receptionToken,
    });
    if (error) throw error;
    return (data ?? []).map((row: { host_name: string }) => row.host_name);
  }
  const workspace = await getReceptionWorkspace();
  if (workspace.reception_token !== receptionToken) return [];
  return loadLocalHosts().map((host) => host.name);
}

export async function addEmployeeHost(name: string, email: string): Promise<EmployeeHost> {
  const client = getSupabase();
  if (client) {
    const { data, error } = await client
      .from("employee_hosts")
      .insert({ name, email })
      .select("id, name, email, created_at")
      .single();
    if (error) throw error;
    return data as EmployeeHost;
  }
  const hosts = loadLocalHosts();
  if (hosts.some((host) => host.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("An employee with this name is already in the directory.");
  }
  const host = { id: crypto.randomUUID(), name, email, created_at: new Date().toISOString() };
  window.localStorage.setItem(HOSTS_KEY, JSON.stringify([...hosts, host]));
  return host;
}

export type BulkHostResult = { added: number; skipped: number; errors: string[] };

const HOST_EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

// Accepts one employee per line as "Name, email" or "Name<TAB>email" (pasted from a spreadsheet or CSV).
export function parseEmployeeList(text: string): { rows: { name: string; email: string }[]; errors: string[] } {
  const rows: { name: string; email: string }[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const parts = line.split(/\t|,|;/).map((part) => part.trim().replace(/^"|"$/g, "").trim());
    const [name = "", email = ""] = parts;
    if (index === 0 && /^name$/i.test(name) && /^e-?mail/i.test(email)) return;
    if (parts.length < 2 || !name || name.length > 120) {
      errors.push(`Line ${index + 1}: expected "Full name, email".`);
    } else if (email.length > 254 || !HOST_EMAIL_PATTERN.test(email)) {
      errors.push(`Line ${index + 1}: "${email}" is not a valid email address.`);
    } else if (seen.has(name.toLowerCase())) {
      errors.push(`Line ${index + 1}: ${name} appears more than once.`);
    } else {
      seen.add(name.toLowerCase());
      rows.push({ name, email });
    }
  });
  return { rows, errors };
}

export async function addEmployeeHostsBulk(text: string): Promise<BulkHostResult> {
  const { rows, errors } = parseEmployeeList(text);
  if (rows.length === 0) return { added: 0, skipped: 0, errors: errors.length ? errors : ["Paste at least one employee."] };
  const existing = new Set((await listEmployeeHosts()).map((host) => host.name.toLowerCase()));
  const fresh = rows.filter((row) => !existing.has(row.name.toLowerCase()));
  const skipped = rows.length - fresh.length;
  const client = getSupabase();
  if (client) {
    if (fresh.length > 0) {
      const { error } = await client.from("employee_hosts").insert(fresh);
      if (error) throw error;
    }
  } else {
    const now = new Date().toISOString();
    window.localStorage.setItem(
      HOSTS_KEY,
      JSON.stringify([...loadLocalHosts(), ...fresh.map((row) => ({ id: crypto.randomUUID(), ...row, created_at: now }))]),
    );
  }
  return { added: fresh.length, skipped, errors };
}

export async function removeEmployeeHost(id: string): Promise<void> {
  const client = getSupabase();
  if (client) {
    const { error } = await client.from("employee_hosts").update({ active: false }).eq("id", id);
    if (error) throw error;
    return;
  }
  window.localStorage.setItem(HOSTS_KEY, JSON.stringify(loadLocalHosts().filter((host) => host.id !== id)));
}

export async function inviteReceptionMember(email: string): Promise<void> {
  const client = getSupabase();
  if (!client) throw new Error("Reception team invitations require a connected Supabase workspace.");
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("Sign in as a company administrator to invite reception staff.");
  const response = await fetch("/api/reception-team", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
  const result = await response.json() as { error?: string };
  if (!response.ok) throw new Error(result.error || "Unable to invite reception team member.");
}

export async function listReceptionMembers(): Promise<ReceptionMember[]> {
  const client = getSupabase();
  if (!client) return [];
  const { data, error } = await client.rpc("list_reception_team");
  if (error) throw error;
  return (data ?? []) as ReceptionMember[];
}

export async function removeReceptionMember(userId: string): Promise<void> {
  const client = getSupabase();
  if (!client) throw new Error("Reception team management requires a connected Supabase workspace.");
  const { data, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!data.session) throw new Error("Sign in as a company administrator to manage reception staff.");
  const response = await fetch("/api/reception-team", {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id: userId }),
  });
  const result = await response.json() as { error?: string };
  if (!response.ok) throw new Error(result.error || "Unable to remove reception team member.");
}

export async function approveDemoGuest(id: string): Promise<void> {
  if (getSupabase()) throw new Error("Visitor approvals must use the authenticated approval endpoint.");
  const guests = loadLocalGuests();
  const guest = guests.find((item) => item.id === id);
  if (!guest || guest.status !== "pending_approval") throw new Error("This visitor is no longer awaiting approval.");
  saveLocalGuests(guests.map((item) => item.id === id
    ? { ...item, status: "checked_in", checked_in_at: new Date().toISOString() }
    : item));
}

export type ReceptionCompany = { company_name: string; logo_url: string | null };

// Public: what the QR check-in page shows at the top. Null = the QR code belongs to no company.
export async function getReceptionCompany(receptionToken: string): Promise<ReceptionCompany | null> {
  const client = getSupabase();
  if (client) {
    const { data, error } = await client.rpc("get_reception_company_by_qr", {
      reception_token: receptionToken,
    });
    if (error) throw error;
    const row = data?.[0] as { company_name?: unknown; logo_url?: unknown } | undefined;
    if (typeof row?.company_name !== "string") return null;
    return { company_name: row.company_name, logo_url: typeof row.logo_url === "string" ? row.logo_url : null };
  }

  const workspace = await getReceptionWorkspace();
  return workspace.reception_token === receptionToken ? { company_name: workspace.company_name, logo_url: null } : null;
}

const LOGO_BUCKET = "company-logos";
const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const LOGO_MAX_BYTES = 5 * 1024 * 1024;

async function adminUserId(client: NonNullable<ReturnType<typeof getSupabase>>): Promise<string> {
  const userId = (await client.auth.getSession()).data.session?.user.id;
  if (!userId) throw new Error("Sign in again to change the company logo.");
  return userId;
}

// The signed-in admin's own logo. Null when none is set (or the logo column isn't deployed yet).
export async function getCompanyLogoUrl(): Promise<string | null> {
  const client = getSupabase();
  if (!client) return null;
  const userId = await adminUserId(client);
  const { data, error } = await client.from("workspaces").select("logo_url").eq("owner_id", userId).maybeSingle();
  if (error) return null;
  return typeof data?.logo_url === "string" ? data.logo_url : null;
}

async function removeOtherLogos(client: NonNullable<ReturnType<typeof getSupabase>>, userId: string, keep?: string) {
  const { data } = await client.storage.from(LOGO_BUCKET).list(userId);
  const stale = (data ?? []).map((file) => `${userId}/${file.name}`).filter((path) => path !== keep);
  if (stale.length) await client.storage.from(LOGO_BUCKET).remove(stale);
}

// Uploads into the admin's own folder (storage rules refuse any other), then points the workspace at it.
export async function uploadCompanyLogo(file: File): Promise<string> {
  const client = getSupabase();
  if (!client) throw new Error("Company logos need Supabase. They are not available in demo mode.");
  const extension = LOGO_TYPES[file.type];
  if (!extension) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > LOGO_MAX_BYTES) throw new Error("The logo must be 5 MB or smaller.");
  const userId = await adminUserId(client);
  const path = `${userId}/logo-${Date.now()}.${extension}`;
  const { error: uploadError } = await client.storage.from(LOGO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) throw new Error(`Unable to upload the logo: ${uploadError.message}`);
  const url = client.storage.from(LOGO_BUCKET).getPublicUrl(path).data.publicUrl;
  const { error: saveError } = await client.from("workspaces").update({ logo_url: url }).eq("owner_id", userId);
  if (saveError) {
    await client.storage.from(LOGO_BUCKET).remove([path]);
    throw new Error(`Unable to save the logo: ${saveError.message}`);
  }
  await removeOtherLogos(client, userId, path);
  return url;
}

export async function removeCompanyLogo(): Promise<void> {
  const client = getSupabase();
  if (!client) return;
  const userId = await adminUserId(client);
  const { error } = await client.from("workspaces").update({ logo_url: null }).eq("owner_id", userId);
  if (error) throw new Error(`Unable to remove the logo: ${error.message}`);
  await removeOtherLogos(client, userId);
}

export type Workspace = {
  id: string;
  owner_id: string;
  company_name: string;
  reception_token: string;
  created_at: string;
  cc_emails?: string[] | null;
  visitor_count?: number | null;
};

export async function listAllWorkspaces(): Promise<Workspace[]> {
  const client = getSupabase();
  if (!client) return [];
  const { data, error } = await client.rpc("list_all_workspaces");
  if (error) throw error;
  return (data ?? []) as Workspace[];
}

// Developers and super admins only (enforced in the database function).
export async function adminUpdateWorkspace(ownerId: string, companyName: string, ccEmails: string[]): Promise<Pick<Workspace, "id" | "owner_id" | "company_name" | "cc_emails">> {
  const client = getSupabase();
  if (!client) throw new Error("Editing companies requires a connected workspace.");
  const { data, error } = await client.rpc("admin_update_workspace", { p_owner_id: ownerId, p_company_name: companyName, p_cc_emails: ccEmails });
  if (error) throw error;
  return data?.[0];
}

// Developers and super admins only. Deletes the company and all of its visitors, hosts and team.
export async function adminDeleteWorkspace(ownerId: string): Promise<void> {
  const client = getSupabase();
  if (!client) throw new Error("Removing companies requires a connected workspace.");
  const { error } = await client.rpc("admin_delete_workspace", { p_owner_id: ownerId });
  if (error) throw error;
}

export async function listGuestsByWorkspace(workspaceOwnerId: string): Promise<Guest[]> {
  const client = getSupabase();
  if (!client) return [];
  const { data, error } = await client.rpc("list_guests_by_workspace", { workspace_owner_id: workspaceOwnerId });
  if (error) throw error;
  return (data ?? []) as Guest[];
}

export type HostResponseVisit = {
  visitor_name: string;
  visitor_company: string;
  purpose: string;
  host_name: string;
  company_name: string;
  status: GuestStatus;
  checked_in_at: string | null;
  host_response: HostResponse | null;
  host_response_note: string | null;
  host_response_at: string | null;
  company_logo_url?: string | null;
};

// Public: the host opens this from the link in their arrival email. The token is the capability.
export async function getHostResponseVisit(responseToken: string): Promise<HostResponseVisit | null> {
  const client = getSupabase();
  if (!client) throw new Error("Host responses need Supabase. They are not available in demo mode.");
  const { data, error } = await client.rpc("get_host_response_visit", { response_token: responseToken });
  if (error) throw error;
  return (data?.[0] as HostResponseVisit | undefined) ?? null;
}

export async function submitHostResponse(responseToken: string, response: HostResponse, note: string): Promise<Pick<HostResponseVisit, "host_response" | "host_response_note" | "host_response_at">> {
  const client = getSupabase();
  if (!client) throw new Error("Host responses need Supabase. They are not available in demo mode.");
  const { data, error } = await client.rpc("submit_host_response", { response_token: responseToken, response, note });
  if (error) throw error;
  return data?.[0];
}

export async function getPendingHostMessages(): Promise<HostMessage[]> {
  const client = getSupabase();
  if (!client) return [];
  const { data, error } = await client.rpc("get_pending_host_messages");
  if (error) throw error;
  return (data ?? []) as HostMessage[];
}

export async function submitHostMessage(hostId: string, messageType: "not_available" | "busy" | "need_time", message: string): Promise<HostMessage> {
  const client = getSupabase();
  if (!client) throw new Error("Host messages require a connected workspace.");
  const { data, error } = await client.rpc("submit_host_message", { host_id: hostId, message_type: messageType, message });
  if (error) throw error;
  return data?.[0] as HostMessage;
}

export async function approveHostMessage(messageId: string): Promise<HostMessage> {
  const client = getSupabase();
  if (!client) throw new Error("Message approval requires authentication.");
  const { data, error } = await client.rpc("approve_host_message", { message_id: messageId });
  if (error) throw error;
  return data?.[0] as HostMessage;
}

export async function rejectHostMessage(messageId: string): Promise<HostMessage> {
  const client = getSupabase();
  if (!client) throw new Error("Message rejection requires authentication.");
  const { data, error } = await client.rpc("reject_host_message", { message_id: messageId });
  if (error) throw error;
  return data?.[0] as HostMessage;
}

export async function updateWorkspaceCcEmails(ccEmails: string[]): Promise<{ company_name: string; cc_emails: string[] }> {
  const client = getSupabase();
  if (!client) throw new Error("Email settings require a connected workspace.");
  if (!supabaseUrl || !supabaseAnonKey) throw new Error("Supabase configuration missing.");

  // Get auth token
  const { data: { session }, error: sessionError } = await client.auth.getSession();
  if (sessionError || !session?.access_token) {
    throw new Error("You must be signed in to update email settings.");
  }

  // Call RPC via HTTP to bypass schema cache
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session.access_token}`,
    "apikey": supabaseAnonKey,
  };

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/update_workspace_cc_emails`, {
    method: "POST",
    headers,
    body: JSON.stringify({ p_cc_emails: ccEmails }),
  });

  if (!response.ok) {
    const error = await response.json();
    console.error("HTTP RPC error:", error);
    throw new Error(error.message || `Failed to update CC emails (${response.status})`);
  }

  const data = await response.json();
  return (Array.isArray(data) ? data[0] : data) as { company_name: string; cc_emails: string[] };
}

