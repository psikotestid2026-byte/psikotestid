/**
 * @vitest-environment happy-dom
 */
import { createElement, useState } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { BiodataStage } from '@/components/assessment/BiodataStage';
import { calendarDateInTimeZone, formatCalendarDateIso, type CalendarDate } from '@/lib/calendarDate';
import {
  BIRTH_DATE_AGE_MESSAGE,
  BIRTH_DATE_FUTURE_MESSAGE,
  CITY_REQUIRED_MESSAGE,
  EMAIL_INVALID_MESSAGE,
  PHONE_REQUIRED_MESSAGE,
} from '@/lib/participantOpening';

function shiftJakartaDate(years: number, days: number): string {
  const today = calendarDateInTimeZone(new Date()) as CalendarDate;
  const shifted = new Date(Date.UTC(today.year + years, today.month - 1, today.day + days));
  return formatCalendarDateIso({
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  });
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cleanups: Array<() => void> = [];

afterEach(() => {
  while (cleanups.length) cleanups.pop()?.();
});

function mount(props: Record<string, unknown> = {}) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root: Root = createRoot(host);
  const calls: Array<string> = [];

  function Harness() {
    const [userName, setUserName] = useState(String(props.userName ?? 'Sari Wulandari'));
    const [email, setEmail] = useState(String(props.email ?? 'sari@example.com'));
    const [phone, setPhone] = useState(String(props.phoneNumber ?? ''));
    const [position, setPosition] = useState(String(props.position ?? ''));
    const [companyName, setCompanyName] = useState(String(props.companyName ?? 'PT Contoh'));
    const [birthDate, setBirthDate] = useState(String(props.dateOfBirth ?? ''));
    const [city, setCity] = useState(String(props.city ?? 'Bandung'));
    return createElement(BiodataStage, {
      userName,
      setUserName,
      email,
      setEmail,
      phoneNumber: phone,
      setPhoneNumber: setPhone,
      position,
      setPosition,
      companyName,
      setCompanyName,
      dateOfBirth: birthDate,
      setDateOfBirth: setBirthDate,
      city,
      setCity,
      companyLocked: Boolean(props.companyLocked),
      onSubmit: () => calls.push('submit'),
      brandColor: '#0f766e',
    });
  }

  act(() => {
    root.render(createElement(Harness));
  });
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
  });
  return { host, calls };
}

function input(host: HTMLElement, id: string) {
  const field = host.querySelector<HTMLInputElement>(`#${id}`);
  if (!field) throw new Error(`Missing #${id}`);
  return field;
}

function typeInto(field: HTMLInputElement, value: string) {
  const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
  proto?.set?.call(field, value);
  act(() => {
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function submit(host: HTMLElement) {
  const form = host.querySelector('form');
  if (!form) throw new Error('Missing form');
  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

describe('data diri form', () => {
  it('shows every field, keeps posisi optional, and blocks an invalid phone or email', () => {
    const view = mount({});
    expect(view.host.textContent).toContain('Data Diri');
    expect(view.host.textContent).toContain('Anda');
    expect(view.host.textContent).toContain('Posisi (jika ada)');
    expect(view.host.textContent).toContain('Perusahaan');
    expect(view.host.textContent).toContain('Kota Domisili');
    expect(view.host.textContent).toContain('No. Telepon');
    expect(input(view.host, 'biodata-position').required).toBe(false);
    expect(input(view.host, 'biodata-name').required).toBe(true);
    expect(input(view.host, 'biodata-email').readOnly).toBe(false);

    typeInto(input(view.host, 'biodata-phone'), '+08123456789');
    typeInto(input(view.host, 'biodata-birth-date'), '1990-05-15');
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(PHONE_REQUIRED_MESSAGE);

    typeInto(input(view.host, 'biodata-phone'), '081234567890');
    typeInto(input(view.host, 'biodata-email'), 'bukan-email');
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(EMAIL_INVALID_MESSAGE);

    typeInto(input(view.host, 'biodata-email'), 'sari@example.com');
    typeInto(input(view.host, 'biodata-city'), '');
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(CITY_REQUIRED_MESSAGE);

    typeInto(input(view.host, 'biodata-city'), 'Bandung');
    typeInto(input(view.host, 'biodata-birth-date'), shiftJakartaDate(0, 1));
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(BIRTH_DATE_FUTURE_MESSAGE);

    typeInto(input(view.host, 'biodata-birth-date'), shiftJakartaDate(-9, 1));
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(BIRTH_DATE_AGE_MESSAGE);

    typeInto(input(view.host, 'biodata-birth-date'), '1990-05-15');
    typeInto(input(view.host, 'biodata-position'), '');
    submit(view.host);
    expect(view.calls).toEqual(['submit']);
  });

  it('locks Perusahaan when the session already belongs to a company', () => {
    const view = mount({
      phoneNumber: '081234567890',
      dateOfBirth: '1990-05-15',
      companyName: 'PT Penerbit Sesi',
      companyLocked: true,
      city: 'Bandung',
    });
    const company = input(view.host, 'biodata-company');
    expect(company.readOnly).toBe(true);
    expect(company.value).toBe('PT Penerbit Sesi');
    expect(view.host.textContent).toContain('penyelenggara sesi ini');
    submit(view.host);
    expect(view.calls).toEqual(['submit']);
    expect(company.value).toBe('PT Penerbit Sesi');
  });

  it('prefills stored data and still lets the participant edit it', () => {
    const view = mount({
      phoneNumber: '081234567890',
      position: 'Analis SDM',
      dateOfBirth: '1990-05-15',
      companyName: 'PT Contoh',
      city: 'Jakarta',
    });
    const phone = input(view.host, 'biodata-phone');
    expect(phone.readOnly).toBe(false);
    expect(phone.value).toBe('081234567890');
    expect(input(view.host, 'biodata-position').value).toBe('Analis SDM');
    expect(input(view.host, 'biodata-company').value).toBe('PT Contoh');
    expect(input(view.host, 'biodata-company').readOnly).toBe(false);
    expect(input(view.host, 'biodata-city').value).toBe('Jakarta');
    typeInto(input(view.host, 'biodata-city'), 'Surabaya');
    submit(view.host);
    expect(view.calls).toEqual(['submit']);
    expect(input(view.host, 'biodata-city').value).toBe('Surabaya');
  });
});
