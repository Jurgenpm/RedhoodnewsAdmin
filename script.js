const SUPABASE_URL = "https://ueueaytvjdtadwbkneea.supabase.co";
const SUPABASE_KEY = "sb_publishable__PFzu6uVbSQqL7v3LT_c_w_26g_8imi";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

let countdown = 60;
let isAdmin = false;

// NEWS LOADING
async function loadNews() {
  const { data, error } = await db
    .from("news")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    document.getElementById("status").textContent = "CONNECTION ERROR";
    return;
  }

  const container = document.getElementById("news");
  container.replaceChildren();

  if (!data || data.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No announcements yet.";
    container.appendChild(empty);
  }

  data.forEach(item => {
    const card = document.createElement("article");
    card.className = "card";

    const category = document.createElement("div");
    category.className = "category";
    category.textContent = "ANNOUNCEMENT";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description;

    const date = document.createElement("div");
    date.className = "date";
    date.textContent = new Date(item.created_at).toLocaleString();

    card.append(category, title, description, date);
    container.appendChild(card);
  });

  document.getElementById("status").textContent = "CONNECTED";
}

// AUTO REFRESH
async function refreshNews() {
  countdown = 60;
  await loadNews();
}

loadNews();

setInterval(() => {
  countdown--;

  document.getElementById("timer").textContent =
    Math.max(0, countdown);

  if (countdown <= 0) {
    refreshNews();
  }
}, 1000);

// ADMIN LOGIN
async function adminLogin() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    alert("Login failed: " + error.message);
    return;
  }

  const { data: admin, error: adminError } = await db
    .from("admins")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminError || !admin) {
    await db.auth.signOut();
    alert("You are not an authorized RED HOOD admin.");
    return;
  }

  isAdmin = true;
  document.getElementById("login").hidden = true;
  document.getElementById("console").hidden = false;
  document.getElementById("response").textContent =
    "ADMIN ACCESS GRANTED.";
}

async function adminLogout() {
  await db.auth.signOut();
  isAdmin = false;

  document.getElementById("login").hidden = false;
  document.getElementById("console").hidden = true;
}

// COMMAND SYSTEM
async function runCommand() {
  if (!isAdmin) return;

  const input = document.getElementById("command");
  const response = document.getElementById("response");
  const command = input.value.trim();

  if (command.startsWith("/event ")) {
    const content = command.slice(7).split("|");

    const title = content[0]?.trim();
    const description = content.slice(1).join("|").trim();

    if (!title || !description) {
      response.textContent =
        "Usage: /event title | description";
      return;
    }

    const { error } = await db.from("news").insert({
      title,
      description
    });

    if (error) {
      response.textContent = "ERROR: " + error.message;
      return;
    }

    response.textContent = "EVENT PUBLISHED!";
    await loadNews();
    input.value = "";
    return;
  }

  if (command === "/eventlist") {
    const { data, error } = await db
      .from("news")
      .select("id,title")
      .order("created_at", { ascending: false });

    if (error) {
      response.textContent = error.message;
      return;
    }

    response.textContent = data.length
      ? data.map(item => item.id + " — " + item.title).join(" | ")
      : "No events found.";

    return;
  }

  if (command.startsWith("/eventdelete ")) {
    const id = command.slice(13).trim();

    const { error } = await db
      .from("news")
      .delete()
      .eq("id", id);

    if (error) {
      response.textContent = "ERROR: " + error.message;
      return;
    }

    response.textContent = "EVENT DELETED!";
    await loadNews();
    input.value = "";
    return;
  }

  response.textContent = "UNKNOWN COMMAND.";
}
