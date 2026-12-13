import { Printer } from '@bcyesil/capacitor-plugin-printer';
import { vi } from 'vitest';

import { SaveAsPdfService } from './save-as-pdf.service';

vi.mock('@bcyesil/capacitor-plugin-printer', () => ({
  Printer: { print: vi.fn() },
}));

const printerPrintMock = vi.mocked(Printer.print);

describe('SaveAsPdfService characterization', () => {
  let service: SaveAsPdfService;

  beforeEach(() => {
    document.body.innerHTML = '';
    service = new SaveAsPdfService();
    printerPrintMock.mockResolvedValue(undefined);
  });

  it('does not invoke the native printer merely by constructing the service', () => {
    expect(service).toBeInstanceOf(SaveAsPdfService);
    expect(printerPrintMock).not.toHaveBeenCalled();
  });

  it('captures the exact target element outer HTML and invokes the printer once per export', async () => {
    document.body.innerHTML = `
      <section id="calendar-preview" data-state="preserved"><h1>Weekly menu</h1></section>
      <section id="other-preview"><h1>Other</h1></section>
    `;

    await expect(service.captureScreen('calendar-preview', 'menu')).resolves.toBeUndefined();

    expect(printerPrintMock).toHaveBeenCalledOnce();
    expect(printerPrintMock).toHaveBeenCalledWith({
      content: '<section id="calendar-preview" data-state="preserved"><h1>Weekly menu</h1></section>',
    });
  });

  it('preserves the printer option baseline and ignores the currently unused document name', async () => {
    document.body.innerHTML = '<div id="preview"><span>Menu</span></div>';

    await service.captureScreen('preview', 'ignored-name');

    expect(printerPrintMock).toHaveBeenCalledWith({
      content: '<div id="preview"><span>Menu</span></div>',
    });
  });

  it('does not call the printer and resolves no work when the target is absent', async () => {
    const result = service.captureScreen('missing-preview', 'menu');

    expect(result).toBeUndefined();
    expect(printerPrintMock).not.toHaveBeenCalled();
  });

  it('surfaces native printer rejection without removing the preview state', async () => {
    const error = new Error('native printer unavailable');
    document.body.innerHTML = '<div id="calendar-preview"><p>Keep this preview</p></div>';
    printerPrintMock.mockRejectedValue(error);

    await expect(service.captureScreen('calendar-preview', 'menu')).rejects.toBe(error);
    expect(document.getElementById('calendar-preview')?.textContent).toBe('Keep this preview');
    expect(printerPrintMock).toHaveBeenCalledOnce();
  });
});
