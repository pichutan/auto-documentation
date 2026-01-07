export function calculateArea(width: number, height: number): number {
  return width * height;
}

export async function fetchUserData(userId: string): Promise<User> {
  const response = await fetch(`https://api.example.com/users/${userId}`);
  const data = await response.json();
  return data;
}

function processArray(items: string[], maxLength?: number): string[] {
  if (maxLength) {
    return items.slice(0, maxLength);
  }
  return items;
}

export class Calculator {
  add(a: number, b: number): number {
    return a + b;
  }

  subtract(a: number, b: number): number {
    return a - b;
  }

  multiply(a: number, b: number): number {
    return a * b;
  }
}

interface User {
  id: string;
  name: string;
  email: string;
}