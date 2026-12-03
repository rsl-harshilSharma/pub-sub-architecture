const form = document.querySelector("#registration-form");
const submitButton = document.querySelector("#submit-button");
const message = document.querySelector("#form-message");
const subscriberIndicators = document.querySelectorAll(".subscriber-indicator");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  message.textContent = "";
  message.classList.remove("error");

  const formData = new FormData(form);

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Registration failed.");
    }

    message.textContent = `${result.message} Both subscribers received the event.`;
    subscriberIndicators.forEach((indicator) => {
      indicator.classList.add("active");
      indicator.setAttribute("aria-label", "Processed");
    });
    form.reset();
  } catch (error) {
    message.textContent = error.message;
    message.classList.add("error");
  } finally {
    submitButton.disabled = false;
  }
});
