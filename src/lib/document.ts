export function stripDocument(value: string): string {
  return value.replace(/\D/g, "");
}

function allDigitsEqual(digits: string): boolean {
  return digits.split("").every((digit) => digit === digits[0]);
}

export function isValidCpf(value: string): boolean {
  const digits = stripDocument(value);

  if (digits.length !== 11 || allDigitsEqual(digits)) {
    return false;
  }

  const numbers = digits.split("").map(Number);

  const firstCheck = numbers
    .slice(0, 9)
    .reduce((total, number, index) => total + number * (10 - index), 0);
  const firstDigit = ((firstCheck * 10) % 11) % 10;

  if (firstDigit !== numbers[9]) {
    return false;
  }

  const secondCheck = numbers
    .slice(0, 10)
    .reduce((total, number, index) => total + number * (11 - index), 0);
  const secondDigit = ((secondCheck * 10) % 11) % 10;

  return secondDigit === numbers[10];
}

export function isValidCnpj(value: string): boolean {
  const digits = stripDocument(value);

  if (digits.length !== 14 || allDigitsEqual(digits)) {
    return false;
  }

  const numbers = digits.split("").map(Number);
  const firstWeights = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const secondWeights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const firstSum = numbers
    .slice(0, 12)
    .reduce((total, number, index) => total + number * firstWeights[index], 0);
  const firstRemainder = firstSum % 11;
  const firstDigit = firstRemainder < 2 ? 0 : 11 - firstRemainder;

  if (firstDigit !== numbers[12]) {
    return false;
  }

  const secondSum = numbers
    .slice(0, 13)
    .reduce((total, number, index) => total + number * secondWeights[index], 0);
  const secondRemainder = secondSum % 11;
  const secondDigit = secondRemainder < 2 ? 0 : 11 - secondRemainder;

  return secondDigit === numbers[13];
}

export function isValidDocument(value: string): boolean {
  const digits = stripDocument(value);

  if (digits.length === 11) {
    return isValidCpf(digits);
  }

  if (digits.length === 14) {
    return isValidCnpj(digits);
  }

  return false;
}

export function formatDocument(value: string): string {
  const digits = stripDocument(value);

  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }

  if (digits.length === 14) {
    return digits.replace(
      /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
      "$1.$2.$3/$4-$5",
    );
  }

  return value;
}
