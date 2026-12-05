const joinView = document.querySelector("#joinView");
const ticketView = document.querySelector("#ticketView");
const joinForm = document.querySelector("#joinForm");
const confirmDialog = document.querySelector("#confirmDialog");
const leaveDialog = document.querySelector("#leaveDialog");

const nameInput = document.querySelector("#customerName");
const phoneInput = document.querySelector("#customerPhone");
const nameError = document.querySelector("#nameError");
const phoneError = document.querySelector("#phoneError");
const channelError = document.querySelector("#channelError");
const confirmedNumber = document.querySelector("#confirmedNumber");

function formatCameroonPhone(rawPhone) {
  const digits = rawPhone.replace(/\D/g, "");
  const groups = [];

  for (let index = 0; index < digits.length; index += 2) {
    groups.push(digits.slice(index, index + 2));
  }

  return groups.join(" ");
}

function normalizePhone(rawPhone) {
  const digits = rawPhone.replace(/\D/g, "");
  return `+237${digits}`;
}

function setError(input, errorElement, message) {
  errorElement.textContent = message;
  if (input) input.classList.toggle("invalid", Boolean(message));
}

function validateForm() {
  const name = nameInput.value.trim();
  const rawPhone = phoneInput.value.replace(/\D/g, "");

  setError(nameInput, nameError, name ? "" : "Please enter your name.");

  let phoneMessage = "";
  if (!rawPhone) {
    phoneMessage = "Please enter your phone number.";
  } else if (!/^(?:6|2)\d{8}$/.test(rawPhone)) {
    phoneMessage = "Enter a valid Cameroon number.";
  }
  setError(phoneInput, phoneError, phoneMessage);

  const selectedChannels = [...joinForm.querySelectorAll('input[name="notificationChannel"]:checked')];
  channelError.textContent = selectedChannels.length
    ? ""
    : "Choose at least one notification method.";

  return Boolean(name) && !phoneMessage && selectedChannels.length > 0;
}

phoneInput.addEventListener("input", () => {
  const digits = phoneInput.value.replace(/\D/g, "").slice(0, 9);
  phoneInput.value = formatCameroonPhone(digits);
  setError(phoneInput, phoneError, "");
});

nameInput.addEventListener("input", () => setError(nameInput, nameError, ""));

joinForm.addEventListener("change", () => {
  const selectedChannels = joinForm.querySelectorAll('input[name="notificationChannel"]:checked');
  channelError.textContent = selectedChannels.length
    ? ""
    : "Choose at least one notification method.";
});

joinForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateForm()) return;

  const phone = normalizePhone(phoneInput.value);
  confirmedNumber.textContent = formatCameroonPhone(phone.replace(/\D/g, "").slice(3))
    ? `+237 ${formatCameroonPhone(phone.replace(/\D/g, "").slice(3))}`
    : phone;
  confirmDialog.showModal();
});

document.querySelector("#closeDialog").addEventListener("click", () => confirmDialog.close());

document.querySelector("#editNumber").addEventListener("click", () => {
  confirmDialog.close();
  phoneInput.focus();
});

document.querySelector("#confirmForm").addEventListener("submit", (event) => {
  event.preventDefault();
  confirmDialog.close();
  generateMockTicket();
});

document.querySelector("#leaveQueue").addEventListener("click", () => leaveDialog.showModal());
document.querySelector("#stayInQueue").addEventListener("click", () => leaveDialog.close());

document.querySelector("#leaveForm").addEventListener("submit", (event) => {
  event.preventDefault();
  leaveDialog.close();
  joinForm.reset();
  phoneInput.value = "";
  nameInput.value = "";
  joinForm.querySelector('input[value="sms"]').checked = true;
  ticketView.hidden = true;
  joinView.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function generateMockTicket() {
  const name = nameInput.value.trim();
  const phone = normalizePhone(phoneInput.value);
  const selectedChannels = [...joinForm.querySelectorAll('input[name="notificationChannel"]:checked')]
    .map((input) => input.value);

  const channelLabels = selectedChannels.map((channel) =>
    channel === "whatsapp" ? "WhatsApp" : "SMS"
  );

  document.querySelector("#ticketName").textContent = name;
  document.querySelector("#ticketPhone").textContent =
    `+237 ${formatCameroonPhone(phone.replace(/\D/g, "").slice(3))}`;
  document.querySelector("#personInitial").textContent =
    name.charAt(0).toUpperCase();
  document.querySelector("#ticketChannel").textContent =
    channelLabels.join(" + ");

  const ticketNumber = `A-${String(Math.floor(Math.random() * 50) + 12).padStart(3, "0")}`;
  document.querySelector("#ticketNumber").textContent = ticketNumber;

  const position = Math.floor(Math.random() * 5) + 2;
  document.querySelector("#queuePosition").textContent =
    `${position}${position === 2 ? "nd" : position === 3 ? "rd" : "th"}`;
  document.querySelector("#waitTime").textContent =
    `${position * 5} min`;

  joinView.hidden = true;
  ticketView.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}