
// Wait until the page is loaded
document.addEventListener("DOMContentLoaded", () => {

    console.log("Wander website loaded successfully!");

    // Smooth navigation
    const links = document.querySelectorAll(
        '.navbar a[href^="#"]'
    );

    links.forEach(link => {
        link.addEventListener("click", (event) => {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (target) {
                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth"
                });
            }
        });
    });

});
