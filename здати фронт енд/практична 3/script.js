const validCredentials = {
  login: "chef_user",
  password: "cook2026"
};

const loginField = document.getElementById("loginField");
const passwordField = document.getElementById("passwordField");
const formElement = document.getElementById("loginForm");
const messageBox = document.getElementById("messageBox");

function showMessage(text, isValid) {
  messageBox.textContent = text;
  messageBox.style.display = "block";
  messageBox.style.padding = "10px 12px";
  messageBox.style.borderRadius = "6px";
  messageBox.style.backgroundColor = isValid ? "#dcfce7" : "#fee2e2";
  messageBox.style.color = isValid ? "#166534" : "#991b1b";
  messageBox.style.border = isValid ? "1px solid #86efac" : "1px solid #fca5a5";
}

// Дія 1: користувач виходить із поля логіну
loginField.addEventListener("blur", function () {
  const value = loginField.value.trim();
  if (value === "") {
    showMessage("Введіть логін (наприклад, chef_user).", false);
  } else if (value.length < 3) {
    showMessage("Логін має бути не коротшим за 3 символи.", false);
  } else {
    showMessage("Логін виглядає правильно.", true);
  }
});

// Дія 2: користувач натискає кнопку «Увійти»
formElement.addEventListener("submit", function (event) {
  event.preventDefault();

  const enteredLogin = loginField.value.trim();
  const enteredPassword = passwordField.value;

  if (enteredLogin === validCredentials.login && enteredPassword === validCredentials.password) {
    showMessage("Вхід успішний! Вітаємо у «Книзі рецептів».", true);
  } else {
    showMessage("Невірний логін або пароль. Спробуйте chef_user та cook2026.", false);
  }
});