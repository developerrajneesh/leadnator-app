/**
 * Leadnator mobile — Leads › Import.
 * Bulk-add leads by pasting CSV text (mobile-friendly, no file picker).
 * Ports the web flow: parse rows → leadsApi.import(rows).
 */

import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { leadsApi } from '../../api/leads';
import {
  WaScreen,
  Card,
  SectionLabel,
  Badge,
  Btn,
} from '../whatsapp/kit';

const SAMPLE_CSV = `name,phone,email,source,status
Jane Doe,+919812345678,jane@example.com,Website,New
Rahul Sharma,+919876543210,rahul@example.com,Referral,New
Priya Patel,+919900112233,priya@example.com,Google Ads,Contacted`;

type LeadRow = { [key: string]: string };

type ParseResult = {
  rows: LeadRow[];
  headers: string[];
  shortRows: number; // rows with fewer columns than the header
};

/** Split a single CSV line into trimmed cells (simple comma split). */
function splitLine(line: string): string[] {
  return line.split(',').map((c) => c.trim());
}

/** Parse pasted CSV text into row objects keyed by the (lowercased) header. */
function parseCsv(text: string): ParseResult {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/\r$/, ''))
    .filter((l) => l.trim() !== '');

  if (lines.length < 2) {
    return { rows: [], headers: [], shortRows: 0 };
  }

  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  let shortRows = 0;
  const rows: LeadRow[] = lines.slice(1).map((line) => {
    const cells = splitLine(line);
    if (cells.length < headers.length) shortRows += 1;
    const obj: LeadRow = {};
    headers.forEach((h, i) => {
      obj[h] = (cells[i] || '').trim();
    });
    return obj;
  });

  return { rows, headers, shortRows };
}

/** Read a lead count off the import result defensively (shape may vary). */
function readImportedCount(result: any, fallback: number): number {
  if (result && typeof result === 'object') {
    const candidates = [
      result.imported,
      result.count,
      result.added,
      result.created,
      Array.isArray(result.leads) ? result.leads.length : undefined,
    ];
    for (const c of candidates) {
      if (typeof c === 'number') return c;
    }
  }
  if (typeof result === 'number') return result;
  return fallback;
}

export default function LeadsImportScreen() {
  const [text, setText] = useState('');
  const [importing, setImporting] = useState(false);

  const parsed = useMemo(() => parseCsv(text), [text]);
  const rows = parsed.rows;
  const preview = rows.slice(0, 5);

  const loadSample = () => setText(SAMPLE_CSV);

  const handleImport = async () => {
    if (!rows.length) return;
    setImporting(true);
    try {
      const result = await leadsApi.import(rows);
      const imported = readImportedCount(result, rows.length);
      setText('');
      Alert.alert(
        'Import complete',
        `${imported} of ${rows.length} lead${rows.length === 1 ? '' : 's'} imported.`,
      );
    } catch (e) {
      Alert.alert(
        'Import failed',
        e instanceof Error ? e.message : 'Something went wrong while importing.',
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <WaScreen title="Import Leads" subtitle="Paste CSV to bulk-add leads">
      {/* Instructions */}
      <SectionLabel>How it works</SectionLabel>
      <Card>
        <View style={styles.cardHead}>
          <View style={[styles.headChip, { backgroundColor: colors.primary50 }]}>
            <FeatherIcon name="file-text" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Expected format</Text>
            <Text style={styles.cardSub}>
              First row is the header. Each following row is one lead.
            </Text>
          </View>
        </View>

        <Text style={styles.body}>
          Include a header row with these columns (order can vary):
        </Text>
        <View style={styles.chipRow}>
          <Badge label="name" />
          <Badge label="phone" />
          <Badge label="email" />
          <Badge label="source" />
          <Badge label="status" />
        </View>
        <Text style={styles.hint}>
          A lead needs a name plus an email or phone. Extra columns are ignored.
        </Text>

        <Btn
          title="Load sample"
          icon="download"
          variant="secondary"
          onPress={loadSample}
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* Paste area */}
      <SectionLabel>Paste CSV</SectionLabel>
      <Card>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          placeholder={'name,phone,email,source,status\nJane Doe,+9198...,jane@example.com,Website,New'}
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          style={styles.textarea}
        />
        {!!text.trim() && (
          <TouchableOpacity
            style={styles.clearRow}
            activeOpacity={0.7}
            onPress={() => setText('')}>
            <FeatherIcon name="x" size={13} color={colors.muted} />
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </Card>

      {/* Preview */}
      {!!text.trim() && (
        <>
          <SectionLabel>Preview</SectionLabel>
          <Card>
            {rows.length === 0 ? (
              <View style={styles.noteRow}>
                <FeatherIcon
                  name="alert-circle"
                  size={16}
                  color={colors.warning}
                />
                <Text style={styles.noteText}>
                  No leads detected yet. Make sure there's a header row plus at
                  least one data row.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.previewHead}>
                  <FeatherIcon
                    name="check-circle"
                    size={17}
                    color={colors.primary}
                  />
                  <Text style={styles.previewTitle}>
                    {rows.length} lead{rows.length === 1 ? '' : 's'} detected
                  </Text>
                </View>

                {parsed.shortRows > 0 && (
                  <View style={styles.noteRow}>
                    <FeatherIcon
                      name="alert-triangle"
                      size={15}
                      color={colors.warning}
                    />
                    <Text style={styles.noteText}>
                      {parsed.shortRows} row
                      {parsed.shortRows === 1 ? ' has' : 's have'} fewer columns
                      than the header — missing values will be left blank.
                    </Text>
                  </View>
                )}

                {/* Mini table */}
                <View style={styles.tableHeadRow}>
                  <Text style={[styles.th, styles.colName]}>Name</Text>
                  <Text style={[styles.th, styles.colPhone]}>Phone</Text>
                  <Text style={[styles.th, styles.colEmail]}>Email</Text>
                </View>
                {preview.map((r, i) => (
                  <View key={i} style={styles.tableRow}>
                    <Text
                      style={[styles.td, styles.colName]}
                      numberOfLines={1}>
                      {r.name || '—'}
                    </Text>
                    <Text
                      style={[styles.td, styles.colPhone]}
                      numberOfLines={1}>
                      {r.phone || '—'}
                    </Text>
                    <Text
                      style={[styles.td, styles.colEmail]}
                      numberOfLines={1}>
                      {r.email || '—'}
                    </Text>
                  </View>
                ))}
                {rows.length > preview.length && (
                  <Text style={styles.moreText}>
                    + {rows.length - preview.length} more…
                  </Text>
                )}
              </>
            )}
          </Card>
        </>
      )}

      {/* Import action */}
      <View style={styles.actionWrap}>
        <Btn
          title={
            rows.length
              ? `Import ${rows.length} lead${rows.length === 1 ? '' : 's'}`
              : 'Import leads'
          }
          icon="upload"
          onPress={handleImport}
          loading={importing}
          disabled={rows.length === 0}
        />
      </View>

      {/* Tips */}
      <SectionLabel>Tips</SectionLabel>
      <Card style={{ marginBottom: spacing.xl }}>
        <Tip
          icon="copy"
          text="Leads are de-duplicated by phone number — pasting the same list twice won't create copies."
        />
        <Tip
          icon="phone"
          text="Use full international phone format (e.g. +919812345678) so messaging and dialing work correctly."
        />
        <Tip
          icon="mail"
          text="Rows without a name, or with no email and no phone, are skipped automatically."
        />
        <Tip
          icon="grid"
          text="Export from your spreadsheet as CSV, then copy all cells and paste here — commas separate columns."
          last
        />
      </Card>
    </WaScreen>
  );
}

function Tip({
  icon,
  text,
  last,
}: {
  icon: string;
  text: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.tipRow, last && { marginBottom: 0 }]}>
      <View style={styles.tipChip}>
        <FeatherIcon name={icon} size={14} color={colors.primary} />
      </View>
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  headChip: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15.5, fontWeight: '800', color: colors.heading },
  cardSub: { fontSize: 12.5, color: colors.muted, marginTop: 2, fontWeight: '500' },

  body: { fontSize: 13.5, color: colors.body, lineHeight: 20, fontWeight: '500' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  hint: { fontSize: 12.5, color: colors.muted, marginTop: 12, lineHeight: 18, fontWeight: '500' },

  textarea: {
    minHeight: 180,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    color: colors.heading,
    fontFamily: 'monospace',
    lineHeight: 19,
  },
  clearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-end',
    marginTop: 10,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  clearText: { fontSize: 12.5, color: colors.muted, fontWeight: '600' },

  previewHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  previewTitle: { fontSize: 15, fontWeight: '800', color: colors.heading },

  noteRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.sm,
    padding: 11,
    marginBottom: 12,
  },
  noteText: { flex: 1, fontSize: 12.5, color: '#92400E', lineHeight: 18, fontWeight: '500' },

  tableHeadRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  th: { fontSize: 11, fontWeight: '700', color: colors.faint, textTransform: 'uppercase', letterSpacing: 0.4 },
  td: { fontSize: 13, color: colors.body, fontWeight: '500' },
  colName: { flex: 1.1, paddingRight: 6 },
  colPhone: { flex: 1.2, paddingRight: 6 },
  colEmail: { flex: 1.5 },
  moreText: { fontSize: 12.5, color: colors.muted, marginTop: 10, fontWeight: '600' },

  actionWrap: { paddingHorizontal: spacing.lg, marginTop: 6, marginBottom: 4 },

  tipRow: { flexDirection: 'row', gap: 11, marginBottom: 14, alignItems: 'flex-start' },
  tipChip: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipText: { flex: 1, fontSize: 13, color: colors.body, lineHeight: 19, fontWeight: '500' },
});
