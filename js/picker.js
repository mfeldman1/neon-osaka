import { mountShowroom } from './showroom.js';

export function buildPicker(defs, selectCar) {
  const container = document.querySelector('.cars');
  container.replaceChildren();
  defs.forEach((def, i) => {
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'car-pick'; card.dataset.car = i;
    card.addEventListener('click', () => selectCar(i));
    const image = document.createElement('img'); image.alt = def.name; image.width = 280; image.height = 140;
    const name = document.createElement('b'); name.textContent = def.name;
    const trait = document.createElement('small'); trait.textContent = def.trait;
    card.append(image, name, trait); container.append(card);
  });
  mountShowroom(defs, container);
}
