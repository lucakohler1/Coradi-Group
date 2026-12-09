// about page: one question open at a time
export function initQuestions() {
  let list = document.querySelector('.asked');
  if (!list) return;

  let items = [...list.querySelectorAll('li')];

  let show = (item) => {
    items.forEach((li) => {
      li.classList.toggle('open', li === item);
      li.querySelector('button').setAttribute('aria-expanded', li === item);
    });
  };

  list.classList.add('ready');
  show(items[0]);

  items.forEach((li) => {
    li.querySelector('button').addEventListener('click', () => {
      list.classList.add('used');
      show(li);
    });
  });
}
