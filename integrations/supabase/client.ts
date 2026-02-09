
/**
 * CRISISLINK LOCAL-STORAGE ENGINE
 * A high-fidelity proxy for Supabase that enables zero-backend offline operation.
 */

// India Bounding Box: [South, West], [North, East]
export const INDIA_BOUNDS: [[number, number], [number, number]] = [
  [6.5546079, 68.1113787],
  [35.6745457, 97.395561]
];

export const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

const generateId = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// ==========================================
// MOCK DATABASE SEED DATA
// ==========================================
const INITIAL_DATA = {
  profiles: [
    {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'admin@crisislink.prototype',
      role: 'admin',
      city: 'Mumbai',
      full_name: 'Strategic Administrator',
      is_approved: true,
      is_online: true,
      department: 'National Command'
    },
    {
      id: '00000000-0000-0000-0000-000000000002',
      email: 'coordinator@crisislink.prototype',
      role: 'coordinator',
      city: 'Mumbai',
      full_name: 'Priya Sharma',
      is_approved: true,
      is_online: true,
      department: 'Disaster Ops'
    },
    {
      id: '00000000-0000-0000-0000-000000000003',
      email: 'volunteer@crisislink.prototype',
      role: 'volunteer',
      city: 'Mumbai',
      full_name: 'Arjun Field Unit',
      is_approved: true,
      is_online: true,
      specialization: 'Search & Rescue'
    },
    {
      id: '00000000-0000-0000-0000-000000000004',
      email: 'manager@crisislink.prototype',
      role: 'resource_manager',
      city: 'Mumbai',
      full_name: 'Logistics Lead',
      is_approved: true,
      is_online: true,
      assigned_center_id: 'center-mumbai-001'
    },
    {
      id: '00000000-0000-0000-0000-000000000005',
      email: 'citizen@crisislink.prototype',
      role: 'community',
      city: 'Mumbai',
      full_name: 'Rohan Resident',
      is_approved: true,
      is_online: true
    }
  ],
  resource_centers: [
    { id: 'center-mumbai-001', name: 'Mumbai West Medical Depot', city: 'Mumbai', address: 'Bandra West Hub', latitude: 19.0596, longitude: 72.8295, type: 'medical' },
    { id: 'center-delhi-001', name: 'Delhi North Food Relief', city: 'Delhi', address: 'Rohini Sector 11', latitude: 28.7144, longitude: 77.1158, type: 'food' },
    { id: 'center-blr-001', name: 'Bengaluru Tech-Response Hub', city: 'Bengaluru', address: 'Electronic City Phase 1', latitude: 12.8448, longitude: 77.6632, type: 'general' }
  ],
  resources: [
    { id: 'res-001', name: 'Oxygen Concentrators', type: 'Medical', quantity: 45, unit: 'Units', status: 'available', center_id: 'center-mumbai-001', city: 'Mumbai', latitude: 19.0596, longitude: 72.8295 },
    { id: 'res-002', name: 'Emergency Trauma Kits', type: 'Medical', quantity: 120, unit: 'Kits', status: 'available', center_id: 'center-mumbai-001', city: 'Mumbai', latitude: 19.0596, longitude: 72.8295 },
    { id: 'res-003', name: 'Dry Rations (Bulk)', type: 'Food', quantity: 1200, unit: 'KG', status: 'available', center_id: 'center-delhi-001', city: 'Delhi', latitude: 28.7144, longitude: 77.1158 },
    { id: 'res-004', name: 'Portable Inverters', type: 'Equipment', quantity: 15, unit: 'Units', status: 'available', center_id: 'center-blr-001', city: 'Bengaluru', latitude: 12.8448, longitude: 77.6632 }
  ],
  incidents: [
    { 
      id: 'inc-001',
      title: 'Monsoon Flood Alert', 
      description: 'Rising water levels in Mithi River near Kurla. Structural instability reported in nearby chawls.', 
      severity: 'high', 
      latitude: 19.0728, 
      longitude: 72.8826, 
      city: 'Mumbai', 
      status: 'active',
      verified: true,
      reporter_name: 'Citizen Sentinel',
      created_at: new Date(Date.now() - 3600000).toISOString()
    },
    { 
      id: 'inc-002',
      title: 'Short Circuit Fire', 
      description: 'Massive fire in industrial warehouse. 3 Units deployed.', 
      severity: 'critical', 
      latitude: 28.6139, 
      longitude: 77.2090, 
      city: 'Delhi', 
      status: 'active',
      verified: true,
      reporter_name: 'Fire Marshal',
      created_at: new Date(Date.now() - 7200000).toISOString()
    }
  ],
  volunteers: [
    { 
      id: 'vol-reg-001',
      profile_id: '00000000-0000-0000-0000-000000000003',
      full_name: 'Arjun Field Unit',
      city: 'Mumbai',
      status: 'active',
      skills: ['Search & Rescue', 'First Aid'],
      availability: true,
      latitude: 19.0760,
      longitude: 72.8777,
      last_seen: new Date().toISOString()
    }
  ],
  dispatches: [],
  reviews: [
    {
      id: 'rev-001',
      full_name: 'Aditi Resident',
      role: 'CITIZEN',
      content: 'The rapid deployment of medical units in Bandra saved my elderly parents. Thank you CrisisLink!',
      rating: 5,
      is_verified: true,
      created_at: new Date(Date.now() - 86400000).toISOString()
    }
  ],
  notifications: [
    {
      id: 'notif-001',
      title: 'System Online',
      message: 'CrisisLink Prototype v2.0 Operational. All sector nodes linked.',
      type: 'info',
      sector: 'National HQ',
      created_at: new Date().toISOString()
    }
  ]
};

class LocalStorageDB {
  private listeners: Set<(payload: any) => void> = new Set();
  
  public auth = {
    signUp: async (params: any) => {
      const users = this.getData('profiles');
      const newUser = { 
        id: generateId(), 
        email: params.email, 
        ...params.options?.data, 
        is_approved: false,
        created_at: new Date().toISOString()
      };
      this.saveData('profiles', [...users, newUser]);
      this.notify('profiles', 'INSERT', newUser);
      return { data: { user: newUser }, error: null };
    },
    signInWithPassword: async (params: any) => {
      const users = this.getData('profiles');
      const user = users.find((u: any) => u.email === params.email);
      if (user) return { data: { user }, error: null };
      return { data: null, error: { message: 'Invalid credentials' } };
    },
    signOut: async () => ({ error: null }),
  };

  constructor() {
    this.init();
    window.addEventListener('storage', () => this.notify('global', 'SYNC', null));
  }

  private init() {
    Object.entries(INITIAL_DATA).forEach(([table, data]) => {
      const key = `crisislink_${table}`;
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(data));
      }
    });
  }

  private getData(table: string): any[] {
    const raw = localStorage.getItem(`crisislink_${table}`);
    return raw ? JSON.parse(raw) : [];
  }

  private saveData(table: string, data: any[]) {
    localStorage.setItem(`crisislink_${table}`, JSON.stringify(data));
  }

  public notify(table: string, eventType: string, data: any) {
    this.listeners.forEach(l => l({ table, eventType, new: data }));
  }

  subscribe(listener: (payload: any) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  from(table: string) {
    return new QueryBuilder(table, this.getData(table), (newData, action, payload) => {
      this.saveData(table, newData);
      this.notify(table, action, payload);
    });
  }

  rpc(name: string, args: any) {
    console.debug(`[RPC] Invoking: ${name}`, args);
    return Promise.resolve({ data: null, error: null });
  }

  channel(name: string) {
    const self = this;
    const chan: any = {
      on: (event: string, filter: any, callback: Function) => {
        const sub = self.subscribe((payload) => {
          // Check if payload matches filter table and event type
          const tableMatch = filter.table === '*' || payload.table === filter.table;
          const eventMatch = filter.event === '*' || payload.eventType === filter.event || !filter.event;
          
          if (tableMatch && eventMatch) {
             callback(payload);
          }
        });
        chan._unsubscribe = sub;
        return chan;
      },
      subscribe: () => chan,
      unsubscribe: () => { if (chan._unsubscribe) chan._unsubscribe(); }
    };
    return chan;
  }

  removeChannel(channel: any) {
    if (channel && channel.unsubscribe) channel.unsubscribe();
  }
}

class QueryBuilder {
  private filters: ((item: any) => boolean)[] = [];
  private orderConfig: { col: string, asc: boolean } | null = null;
  private limitCount: number | null = null;
  private isSingle = false;
  private action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private payload: any = null;

  constructor(
    private table: string, 
    private initialData: any[], 
    private onSave: (newData: any[], action: string, data: any) => void
  ) {}

  select(query = '*', options?: { count?: string, head?: boolean }) {
    this.action = 'select';
    return this;
  }

  eq(col: string, val: any) {
    this.filters.push(item => item[col] === val);
    return this;
  }

  neq(col: string, val: any) {
    this.filters.push(item => item[col] !== val);
    return this;
  }

  in(col: string, vals: any[]) {
    this.filters.push(item => vals.includes(item[col]));
    return this;
  }

  contains(col: string, vals: any[]) {
    this.filters.push(item => {
      const arr = item[col];
      return Array.isArray(arr) && vals.every(v => arr.includes(v));
    });
    return this;
  }

  order(col: string, { ascending = true } = {}) {
    this.orderConfig = { col, asc: ascending };
    return this;
  }

  limit(num: number) {
    this.limitCount = num;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  insert(newData: any | any[]) {
    this.action = 'insert';
    this.payload = newData;
    return this;
  }

  update(updates: any) {
    this.action = 'update';
    this.payload = updates;
    return this;
  }

  upsert(newData: any | any[], options?: any) {
    this.action = 'upsert';
    this.payload = newData;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | undefined | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute() {
    let result = [...this.initialData];

    if (this.action === 'select') {
      result = result.filter(item => this.filters.every(f => f(item)));
      if (this.orderConfig) {
        result.sort((a, b) => {
          const valA = a[this.orderConfig!.col];
          const valB = b[this.orderConfig!.col];
          if (valA < valB) return this.orderConfig!.asc ? -1 : 1;
          if (valA > valB) return this.orderConfig!.asc ? 1 : -1;
          return 0;
        });
      }
      if (this.limitCount) result = result.slice(0, this.limitCount);
      const finalData = this.isSingle ? result[0] : result;
      return { data: finalData, error: null, count: result.length };
    }

    if (this.action === 'insert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const itemsWithIds = items.map((i: any) => ({ 
        id: i.id || generateId(), 
        created_at: new Date().toISOString(),
        ...i 
      }));
      this.onSave([...this.initialData, ...itemsWithIds], 'INSERT', itemsWithIds[0]);
      return { data: itemsWithIds, error: null };
    }

    if (this.action === 'update') {
      let updatedFirst: any = null;
      const updated = this.initialData.map(item => {
        if (this.filters.every(f => f(item))) {
          const u = { ...item, ...this.payload, updated_at: new Date().toISOString() };
          if (!updatedFirst) updatedFirst = u;
          return u;
        }
        return item;
      });
      if (updatedFirst) {
        this.onSave(updated, 'UPDATE', updatedFirst);
      }
      return { data: null, error: null };
    }

    if (this.action === 'upsert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      let updated = [...this.initialData];
      let lastUpdated: any = null;
      items.forEach((item: any) => {
        const idx = updated.findIndex(i => i.id === item.id);
        if (idx > -1) {
          updated[idx] = { ...updated[idx], ...item, updated_at: new Date().toISOString() };
          lastUpdated = updated[idx];
        } else {
          const newItem = { id: item.id || generateId(), created_at: new Date().toISOString(), ...item };
          updated.push(newItem);
          lastUpdated = newItem;
        }
      });
      this.onSave(updated, 'UPDATE', lastUpdated);
      return { data: items, error: null };
    }

    if (this.action === 'delete') {
      const updated = this.initialData.filter(item => !this.filters.every(f => f(item)));
      this.onSave(updated, 'DELETE', null);
      return { error: null };
    }

    return { data: null, error: null };
  }
}

export const supabase = new LocalStorageDB();
