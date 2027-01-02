// src/utils/picture.js

const SIZE = 160;

/** The middle of a picture, as a small square that can be saved with the account */
export const makeSmall = async (file) => {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // behind a picture with see-through parts
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/jpeg', 0.85);
};
