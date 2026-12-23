const form = document.querySelector("#inquiry");
const fields = [...form.querySelectorAll("input, textarea")];
const feedback = form.querySelector('[role="status"]');
const errors = {};
form.hidden = false;

function validate(field) {
  const { id, value } = field;
  let error = "";
  if (!value.trim()) error = "필수 입력 항목입니다.";
  else if (id === "email" && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
    error = "이메일 주소를 확인해 주세요.";
  }
  errors[id] = error;
  field.setAttribute("aria-invalid", String(Boolean(errors[id])));
  document.querySelector(`#${id}-error`).textContent = errors[id];
}

fields.forEach((field) =>
  field.addEventListener("input", () => {
    validate(field);
    feedback.textContent = "입력값만 확인하며 이메일은 발송되지 않습니다.";
  }),
);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  fields.forEach(validate);
  const invalid = fields.find((field) => errors[field.id]);
  if (invalid) {
    invalid.focus();
    return;
  }
  feedback.textContent = "입력 확인이 완료되었습니다. 이메일은 발송되지 않았습니다.";
});
