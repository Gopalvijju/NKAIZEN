const { supabase } = require('../config/postgres');
const { randomUUID: uuidv4 } = require('crypto');

// Helper to convert Sequelize where clauses to Supabase filters
const applyWhere = (query, where) => {
  if (!where) return query;
  for (const [key, value] of Object.entries(where)) {
    if (value && typeof value === 'object') {
      const symbols = Object.getOwnPropertySymbols(value);
      if (symbols.length > 0) {
        for (const sym of symbols) {
          const op = sym.description;
          const val = value[sym];
          if (op === 'eq') query = query.eq(key, val);
          else if (op === 'ne') query = query.neq(key, val);
          else if (op === 'gt') query = query.gt(key, val);
          else if (op === 'gte') query = query.gte(key, val);
          else if (op === 'lt') query = query.lt(key, val);
          else if (op === 'lte') query = query.lte(key, val);
          else if (op === 'in') query = query.in(key, val);
          else if (op === 'notIn') query = query.notIn(key, val);
          else if (op === 'between') query = query.gte(key, val[0]).lte(key, val[1]);
          else if (op === 'like') query = query.ilike(key, val.replace(/%/g, '*'));
        }
      } else {
        // Fallback for objects without symbols
        query = query.eq(key, value);
      }
    } else {
      query = query.eq(key, value);
    }
  }
  return query;
};

const createModel = (tableName) => {
  return {
    findAndCountAll: async ({ where, order, offset, limit, attributes }) => {
      let query = supabase.from(tableName).select(attributes ? attributes.join(',') : '*', { count: 'exact' });
      query = applyWhere(query, where);
      if (order && order.length > 0) {
        query = query.order(order[0][0], { ascending: order[0][1] === 'ASC' });
      }
      if (offset !== undefined && limit !== undefined) {
        query = query.range(offset, offset + limit - 1);
      }
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data || [], count: count || 0 };
    },
    findAll: async ({ where, attributes, order, limit, offset }) => {
      let query = supabase.from(tableName).select(attributes ? attributes.join(',') : '*');
      query = applyWhere(query, where);
      if (order && order.length > 0) {
        query = query.order(order[0][0], { ascending: order[0][1] === 'ASC' });
      }
      if (offset !== undefined && limit !== undefined) {
        query = query.range(offset, offset + limit - 1);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data.map(d => ({ ...d, toJSON: () => d }));
    },
    findOne: async ({ where, attributes }) => {
      let query = supabase.from(tableName).select(attributes ? attributes.join(',') : '*');
      query = applyWhere(query, where);
      const { data, error } = await query.limit(1).single();
      if (error && error.code !== 'PGRST116') throw error; // PGRST116 is no rows
      if (!data) return null;
      return { ...data, toJSON: () => data };
    },
    create: async (data) => {
      if (!data.id) data.id = uuidv4();
      const { data: created, error } = await supabase.from(tableName).insert([data]).select().single();
      if (error) throw error;
      return { ...created, toJSON: () => created };
    },
    bulkCreate: async (records) => {
      const recordsWithIds = records.map(r => ({
        id: r.id || uuidv4(),
        ...r
      }));
      const { data, error } = await supabase.from(tableName).insert(recordsWithIds).select();
      if (error) throw error;
      return data.map(d => ({ ...d, toJSON: () => d }));
    },
    update: async (updates, { where }) => {
      let query = supabase.from(tableName).update(updates);
      query = applyWhere(query, where);
      const { data, error } = await query.select();
      if (error) throw error;
      return [data ? data.length : 0];
    },
    destroy: async ({ where }) => {
      let query = supabase.from(tableName).delete();
      query = applyWhere(query, where);
      const { error } = await query;
      if (error) throw error;
      return 1;
    },
    sum: async (column, { where }) => {
      let query = supabase.from(tableName).select(column);
      query = applyWhere(query, where);
      const { data, error } = await query;
      if (error) throw error;
      return data.reduce((s, row) => s + (row[column] || 0), 0);
    },
    count: async ({ where }) => {
      let query = supabase.from(tableName).select('*', { count: 'exact', head: true });
      query = applyWhere(query, where);
      const { count, error } = await query;
      if (error) throw error;
      return count || 0;
    }
  };
};

const PayrollRegister = createModel('payroll_register');
const Invoice = createModel('invoices');
const ComplianceFiling = createModel('compliance_filings');
const AuditLog = createModel('audit_logs');

module.exports = { PayrollRegister, Invoice, ComplianceFiling, AuditLog };
