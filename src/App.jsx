import React, { useState, useEffect, useMemo } from 'react';
import {
    Plus, Trash2, Search, Home, User, Calendar,
    Phone, Mail, FileText, X, CheckCircle, AlertCircle,
    Edit2, AlertTriangle, Wallet, Zap, Droplet, Flame,
    ArrowLeft, Bell, TrendingUp, CheckSquare, Square, CreditCard,
    Wrench, AlertOctagon, CheckCircle2, Clock, Lock, LogOut, ShieldCheck
} from 'lucide-react';

const STORAGE_KEY = 'miesz_co_db_v3';

const generateId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

const initialFormState = {
    name: '',
    address: '',
    landlord: { firstName: '', lastName: '', phone: '', email: '' },
    contract: { expiryDate: '', conditions: '' },
    bills: [],
    meters: [],
    faults: []
};

const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(amount);
};

const getStatusColor = (dateString) => {
    if (!dateString) return 'bg-gray-100 text-gray-700 border-gray-200';
    const today = new Date();
    const target = new Date(dateString);
    const diffTime = target - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'bg-rose-100 text-rose-700 border-rose-200';
    if (diffDays < 30) return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
};

const getStatusLabel = (dateString) => {
    if (!dateString) return 'Nieokreślony';
    const today = new Date();
    const target = new Date(dateString);
    const diffTime = target - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Wygasła';
    if (diffDays < 30) return `Wygasa za ${diffDays} dni`;
    return 'Aktywna';
};

const Toast = ({ message, type, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const bg = type === 'success' ? 'bg-emerald-600' : type === 'delete' ? 'bg-slate-800' : 'bg-rose-600';
    const Icon = type === 'success' ? CheckCircle : AlertCircle;

    return (
        <div className={`fixed bottom-4 right-4 ${bg} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300 z-50`}>
            <Icon size={20} />
            <span className="font-medium">{message}</span>
        </div>
    );
};

const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center p-6 border-b border-slate-100 sticky top-0 bg-white z-10">
                    <h3 className="text-xl font-bold text-slate-800">{title}</h3>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6">
                    {children}
                </div>
            </div>
        </div>
    );
};

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
                <div className="flex items-center gap-4 text-rose-600 mb-4">
                    <div className="p-3 bg-rose-100 rounded-full">
                        <AlertTriangle size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                </div>
                <p className="text-slate-600 mb-6 ml-14">{message}</p>
                <div className="flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors">
                        Anuluj
                    </button>
                    <button onClick={onConfirm} className="px-4 py-2 bg-rose-600 text-white rounded-lg font-medium hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200">
                        Potwierdź
                    </button>
                </div>
            </div>
        </div>
    );
};

const PropertyFinancials = ({ property, onUpdate, showToast, isReadOnly = false }) => {
    const [activeTab, setActiveTab] = useState('bills');
    const [newBill, setNewBill] = useState({ type: 'Czynsz', amount: '', dueDate: '', description: '' });
    const [newMeter, setNewMeter] = useState({ type: 'Prąd', value: '', date: '', unit: 'kWh' });
    const [newFault, setNewFault] = useState({ title: '', priority: 'Normalny', date: '', description: '' });

    const bills = property.bills || [];
    const meters = property.meters || [];
    const faults = property.faults || [];

    const stats = useMemo(() => {
        const unpaid = bills.filter(b => !b.isPaid);
        const totalUnpaid = unpaid.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);
        const nextDue = unpaid.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];
        return { totalUnpaid, nextDue, unpaidCount: unpaid.length };
    }, [bills]);

    const handleAddBill = (e) => {
        e.preventDefault();
        const bill = { ...newBill, id: generateId(), isPaid: false };
        const updatedProperty = { ...property, bills: [bill, ...bills] };
        onUpdate(updatedProperty);
        setNewBill({ type: 'Czynsz', amount: '', dueDate: '', description: '' });
        showToast('Dodano nowy rachunek');
    };

    const handleAddMeter = (e) => {
        e.preventDefault();
        const reading = { ...newMeter, id: generateId() };
        const updatedProperty = { ...property, meters: [reading, ...meters] };
        onUpdate(updatedProperty);
        setNewMeter({ ...newMeter, value: '', date: '' });
        showToast('Zapisano odczyt licznika');
    };

    const handleAddFault = (e) => {
        e.preventDefault();
        const fault = { ...newFault, id: generateId(), status: 'Otwarty' };
        const updatedProperty = { ...property, faults: [fault, ...faults] };
        onUpdate(updatedProperty);
        setNewFault({ title: '', priority: 'Normalny', date: '', description: '' });
        showToast('Dodano zgłoszenie usterki');
    };

    const toggleBillPaid = (billId) => {
        if (isReadOnly) return;
        const updatedBills = bills.map(b => b.id === billId ? { ...b, isPaid: !b.isPaid } : b);
        onUpdate({ ...property, bills: updatedBills });
    };

    const resolveFault = (faultId) => {
        if (isReadOnly) return;
        const updatedFaults = faults.map(f => f.id === faultId ? { ...f, status: 'Rozwiązany' } : f);
        onUpdate({ ...property, faults: updatedFaults });
        showToast('Oznaczono jako rozwiązane');
    };

    const deleteBill = (billId) => {
        if(window.confirm("Usunąć ten rachunek?")) {
            const updatedBills = bills.filter(b => b.id !== billId);
            onUpdate({ ...property, bills: updatedBills });
        }
    };

    const sendReminder = () => {
        showToast(`Wysłano przypomnienie SMS na numer ${property.landlord.phone}`, 'success');
    };

    const handlePayment = () => {
        showToast('Symulacja: Przekierowanie do bramki płatności...', 'success');
    };

    const MeterIcon = ({ type }) => {
        switch(type) {
            case 'Woda': return <Droplet size={16} className="text-blue-500" />;
            case 'Gaz': return <Flame size={16} className="text-orange-500" />;
            case 'Prąd': return <Zap size={16} className="text-yellow-500" />;
            default: return <TrendingUp size={16} className="text-gray-500" />;
        }
    };

    const getPriorityColor = (priority) => {
        switch(priority) {
            case 'Wysoki': return 'text-rose-600 bg-rose-50 border-rose-200';
            case 'Normalny': return 'text-blue-600 bg-blue-50 border-blue-200';
            case 'Niski': return 'text-slate-600 bg-slate-100 border-slate-200';
            default: return 'text-slate-600 bg-slate-100';
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2 text-slate-500">
                        <Wallet size={20} />
                        <span className="text-sm font-medium uppercase">Saldo (do zapłaty)</span>
                    </div>
                    <div className="text-2xl font-bold text-slate-900">{formatCurrency(stats.totalUnpaid)}</div>
                    <div className="text-xs text-rose-500 mt-1 font-medium">
                        {stats.unpaidCount} nieopłaconych rachunków
                    </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2 text-slate-500">
                        <Calendar size={20} />
                        <span className="text-sm font-medium uppercase">Najbliższy termin</span>
                    </div>
                    <div className="text-xl font-bold text-slate-900">
                        {stats.nextDue ? stats.nextDue.dueDate : 'Brak zaległości'}
                    </div>
                    {stats.nextDue && (
                        <div className="text-xs text-slate-400 mt-1 truncate">
                            {stats.nextDue.type} - {formatCurrency(stats.nextDue.amount)}
                        </div>
                    )}
                </div>

                {!isReadOnly && (
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 flex flex-col justify-center items-center text-center">
                        <button
                            onClick={sendReminder}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                        >
                            <Bell size={18} />
                            Wyślij przypomnienie
                        </button>
                        <p className="text-xs text-indigo-400 mt-2">
                            Email lub SMS do wynajmującego
                        </p>
                    </div>
                )}
                {isReadOnly && (
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col justify-center items-center text-center">
                         <div className="text-emerald-700 font-medium flex items-center gap-2">
                             <ShieldCheck size={24}/>
                             Status Najemcy
                         </div>
                         <p className="text-xs text-emerald-600 mt-2">
                             Masz dostęp do podglądu płatności i zgłaszania usterek.
                         </p>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="flex border-b border-slate-200 overflow-x-auto">
                    <button
                        onClick={() => setActiveTab('bills')}
                        className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-colors min-w-[150px] ${activeTab === 'bills' ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <CreditCard size={18} /> Rachunki i płatności
                    </button>
                    <button
                        onClick={() => setActiveTab('meters')}
                        className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-colors min-w-[150px] ${activeTab === 'meters' ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <Zap size={18} /> Liczniki i media
                    </button>
                    <button
                        onClick={() => setActiveTab('faults')}
                        className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-colors min-w-[150px] ${activeTab === 'faults' ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <Wrench size={18} /> Usterki i zgłoszenia
                    </button>
                </div>

                <div className="p-6">
                    {activeTab === 'bills' && (
                        <div className={`grid grid-cols-1 ${!isReadOnly ? 'lg:grid-cols-3' : ''} gap-8`}>
                            <div className={`${!isReadOnly ? 'lg:col-span-2' : ''} space-y-4`}>
                                <h4 className="font-bold text-slate-800 mb-4">Historia rachunków</h4>
                                {bills.length === 0 ? (
                                    <div className="text-center py-8 text-slate-400 border-2 border-dashed rounded-lg">Brak zarejestrowanych rachunków</div>
                                ) : (
                                    <div className="space-y-3">
                                        {bills.map(bill => (
                                            <div key={bill.id} className={`flex items-center justify-between p-4 rounded-lg border ${bill.isPaid ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-l-4 border-l-rose-500 border-y border-r border-slate-200 shadow-sm'}`}>
                                                <div className="flex items-center gap-4">
                                                    <button 
                                                        onClick={() => toggleBillPaid(bill.id)} 
                                                        className={`transition-colors ${isReadOnly ? 'cursor-default' : 'cursor-pointer hover:text-indigo-600 text-slate-400'}`}
                                                    >
                                                        {bill.isPaid ? <CheckSquare size={24} className="text-emerald-500" /> : <Square size={24} />}
                                                    </button>
                                                    <div>
                                                        <div className="font-bold text-slate-800">{bill.type}</div>
                                                        <div className="text-xs text-slate-500">Termin: {bill.dueDate}</div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4 sm:gap-6">
                                                    <div className={`font-mono font-medium ${bill.isPaid ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                                                        {formatCurrency(bill.amount)}
                                                    </div>
                                                    
                                                    {isReadOnly && !bill.isPaid && (
                                                        <button 
                                                            onClick={handlePayment}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-md hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200 cursor-pointer"
                                                        >
                                                            <CreditCard size={14} />
                                                            Zapłać
                                                        </button>
                                                    )}

                                                    {!isReadOnly && (
                                                        <button onClick={() => deleteBill(bill.id)} className="text-slate-300 hover:text-rose-500 cursor-pointer">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {!isReadOnly && (
                                <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 h-fit">
                                    <h4 className="font-bold text-slate-800 mb-4">Nowy rachunek</h4>
                                    <form onSubmit={handleAddBill} className="space-y-3">
                                        <select
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={newBill.type}
                                            onChange={e => setNewBill({...newBill, type: e.target.value})}
                                        >
                                            <option>Czynsz</option>
                                            <option>Prąd</option>
                                            <option>Gaz</option>
                                            <option>Woda</option>
                                            <option>Internet</option>
                                            <option>Inne</option>
                                        </select>
                                        <input
                                            type="number"
                                            step="0.01"
                                            placeholder="Kwota (PLN)"
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            required
                                            value={newBill.amount}
                                            onChange={e => setNewBill({...newBill, amount: e.target.value})}
                                        />
                                        <input
                                            type="date"
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            required
                                            value={newBill.dueDate}
                                            onChange={e => setNewBill({...newBill, dueDate: e.target.value})}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Opis (opcjonalnie)"
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={newBill.description}
                                            onChange={e => setNewBill({...newBill, description: e.target.value})}
                                        />
                                        <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded font-medium hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer">
                                            Dodaj do listy
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'meters' && (
                        <div className={`grid grid-cols-1 ${!isReadOnly ? 'lg:grid-cols-3' : ''} gap-8`}>
                            <div className={`${!isReadOnly ? 'lg:col-span-2' : ''}`}>
                                <h4 className="font-bold text-slate-800 mb-4">Rejestr odczytów</h4>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left text-slate-600">
                                        <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                        <tr>
                                            <th className="px-4 py-3 rounded-l-lg">Typ</th>
                                            <th className="px-4 py-3">Data</th>
                                            <th className="px-4 py-3">Wartość</th>
                                            <th className="px-4 py-3 rounded-r-lg">Jednostka</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {meters.length === 0 ? (
                                            <tr><td colSpan="4" className="text-center py-4 italic text-slate-400">Brak odczytów</td></tr>
                                        ) : meters.sort((a,b) => new Date(b.date) - new Date(a.date)).map(meter => (
                                            <tr key={meter.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="px-4 py-3 font-medium text-slate-900 flex items-center gap-2">
                                                    <MeterIcon type={meter.type} /> {meter.type}
                                                </td>
                                                <td className="px-4 py-3">{meter.date}</td>
                                                <td className="px-4 py-3 font-mono">{meter.value}</td>
                                                <td className="px-4 py-3 text-slate-500">{meter.unit}</td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            {!isReadOnly && (
                                <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 h-fit">
                                    <h4 className="font-bold text-slate-800 mb-4">Dodaj odczyt</h4>
                                    <form onSubmit={handleAddMeter} className="space-y-3">
                                        <div className="grid grid-cols-2 gap-2">
                                            <select
                                                className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                                value={newMeter.type}
                                                onChange={e => {
                                                    const unit = e.target.value === 'Woda' || e.target.value === 'Gaz' ? 'm3' : 'kWh';
                                                    setNewMeter({...newMeter, type: e.target.value, unit});
                                                }}
                                            >
                                                <option>Prąd</option>
                                                <option>Woda</option>
                                                <option>Gaz</option>
                                            </select>
                                            <input
                                                type="text"
                                                className="w-full p-2 rounded border border-slate-300 text-sm bg-slate-100 cursor-not-allowed"
                                                readOnly
                                                value={newMeter.unit}
                                            />
                                        </div>
                                        <input
                                            type="number"
                                            step="0.001"
                                            placeholder="Wartość odczytu"
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            required
                                            value={newMeter.value}
                                            onChange={e => setNewMeter({...newMeter, value: e.target.value})}
                                        />
                                        <input
                                            type="date"
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            required
                                            value={newMeter.date}
                                            onChange={e => setNewMeter({...newMeter, date: e.target.value})}
                                        />
                                        <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded font-medium hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer">
                                            Zapisz odczyt
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'faults' && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 space-y-4">
                                <h4 className="font-bold text-slate-800 mb-4">Zgłoszone usterki</h4>
                                {faults.length === 0 ? (
                                    <div className="text-center py-8 text-slate-400 border-2 border-dashed rounded-lg">Brak zgłoszonych usterek</div>
                                ) : (
                                    <div className="space-y-3">
                                        {faults.sort((a,b) => new Date(b.date) - new Date(a.date)).map(fault => (
                                            <div key={fault.id} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <h5 className="font-bold text-slate-900">{fault.title}</h5>
                                                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${getPriorityColor(fault.priority)}`}>
                                                                {fault.priority}
                                                            </span>
                                                        </div>
                                                        <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                                            <Clock size={12} /> {fault.date}
                                                        </span>
                                                    </div>
                                                    {fault.status === 'Otwarty' ? (
                                                        !isReadOnly ? (
                                                            <button
                                                                onClick={() => resolveFault(fault.id)}
                                                                className="text-xs flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer font-medium"
                                                            >
                                                                <CheckCircle2 size={12} /> Rozwiąż
                                                            </button>
                                                        ) : (
                                                            <span className="text-xs flex items-center gap-1 bg-amber-50 text-amber-600 px-3 py-1.5 rounded-full border border-amber-200 font-medium">
                                                                <Clock size={12} /> W toku
                                                            </span>
                                                        )
                                                    ) : (
                                                        <span className="text-xs flex items-center gap-1 bg-slate-100 text-slate-500 px-3 py-1.5 rounded-full border border-slate-200 font-medium">
                                                            <CheckCircle2 size={12} /> Rozwiązany
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-3 rounded border border-slate-100">
                                                    {fault.description || 'Brak opisu.'}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 h-fit">
                                <h4 className="font-bold text-slate-800 mb-4">Dodaj zgłoszenie</h4>
                                <form onSubmit={handleAddFault} className="space-y-3">
                                    <input
                                        type="text"
                                        placeholder="Tytuł usterki"
                                        className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                        required
                                        value={newFault.title}
                                        onChange={e => setNewFault({...newFault, title: e.target.value})}
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <select
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={newFault.priority}
                                            onChange={e => setNewFault({...newFault, priority: e.target.value})}
                                        >
                                            <option>Niski</option>
                                            <option>Normalny</option>
                                            <option>Wysoki</option>
                                        </select>
                                        <input
                                            type="date"
                                            className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                            required
                                            value={newFault.date}
                                            onChange={e => setNewFault({...newFault, date: e.target.value})}
                                        />
                                    </div>
                                    <textarea
                                        placeholder="Opis problemu..."
                                        rows="3"
                                        className="w-full p-2 rounded border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                                        value={newFault.description}
                                        onChange={e => setNewFault({...newFault, description: e.target.value})}
                                    />
                                    <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded font-medium hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer">
                                        Zapisz zgłoszenie
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const LoginPage = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (username === 'rentier' && password === 'rentier') {
            onLogin('landlord');
        } else if (username === 'user' && password === 'user') {
            onLogin('tenant');
        } else {
            setError('Nieprawidłowy login lub hasło');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col md:flex-row">
                <div className="w-full p-8 md:p-10">
                    <div className="flex justify-center mb-8">
                        <div className="bg-indigo-600 p-3 rounded-xl text-white shadow-lg shadow-indigo-200">
                            <Home size={32} />
                        </div>
                    </div>
                    
                    <h2 className="text-2xl font-bold text-center text-slate-900 mb-1">
                        Witaj w <span className="text-indigo-600">miesz.co</span>
                    </h2>
                    <p className="text-slate-500 text-center text-sm mb-8">Zaloguj się do swojego konta</p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Użytkownik</label>
                            <div className="relative">
                                <User className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                <input 
                                    type="text" 
                                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                    placeholder="np. rentier lub user"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Hasło</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                <input 
                                    type="password" 
                                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                    placeholder="•••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="text-rose-500 text-sm text-center bg-rose-50 py-2 rounded-lg border border-rose-100 animate-in fade-in slide-in-from-top-1">
                                {error}
                            </div>
                        )}

                        <button 
                            type="submit"
                            className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white py-2.5 rounded-lg font-semibold shadow-md hover:shadow-lg hover:from-indigo-700 hover:to-violet-700 transition-all transform active:scale-95 mt-2"
                        >
                            Zaloguj się
                        </button>
                    </form>
                    
                    <div className="mt-6 text-center text-xs text-slate-400">
                        <p>Dostęp testowy:</p>
                        <p>Rentier: rentier / rentier</p>
                        <p>Najemca: user / user</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const TenantDashboard = ({ properties, onLogout, onUpdate, showToast }) => {
    const myProperty = properties.length > 0 ? properties[0] : null;

    return (
        <div className="min-h-screen bg-slate-50">
             <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-600 p-2 rounded-lg text-white">
                                <User size={20} />
                            </div>
                            <span className="text-xl font-bold text-slate-800">Panel Najemcy</span>
                        </div>
                        <button onClick={onLogout} className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 transition-colors">
                            <LogOut size={18} />
                            <span className="hidden sm:inline">Wyloguj</span>
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-4xl mx-auto px-4 py-8">
                {myProperty ? (
                    <div className="space-y-6">
                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h1 className="text-2xl font-bold text-slate-900">{myProperty.name}</h1>
                            <p className="text-slate-500 flex items-center gap-2 mt-1">
                                <Home size={18} /> {myProperty.address}
                            </p>
                            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-4 sm:gap-8">
                                <div>
                                    <span className="text-xs font-bold uppercase text-slate-400">Właściciel</span>
                                    <p className="font-medium">{myProperty.landlord.firstName} {myProperty.landlord.lastName}</p>
                                </div>
                                <div>
                                    <span className="text-xs font-bold uppercase text-slate-400">Kontakt</span>
                                    <p className="font-medium">{myProperty.landlord.phone}</p>
                                </div>
                                <div>
                                    <span className="text-xs font-bold uppercase text-slate-400">Email</span>
                                    <p className="font-medium">{myProperty.landlord.email}</p>
                                </div>
                            </div>
                         </div>

                         <PropertyFinancials 
                            property={myProperty} 
                            onUpdate={onUpdate} 
                            showToast={showToast} 
                            isReadOnly={true}
                        />
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white rounded-xl border-dashed border-2 border-slate-200">
                        <Home size={48} className="mx-auto text-slate-300 mb-4" />
                        <h3 className="text-lg font-medium text-slate-900">Brak przypisanej nieruchomości</h3>
                        <p className="text-slate-500">Skontaktuj się z właścicielem w celu przypisania dostępu.</p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default function App() {
    const [currentUser, setCurrentUser] = useState(null);
    const [properties, setProperties] = useState([]);
    
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [toast, setToast] = useState(null);
    const [currentView, setCurrentView] = useState('dashboard');
    const [selectedPropertyId, setSelectedPropertyId] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null });
    const [formData, setFormData] = useState(initialFormState);

    useEffect(() => {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            try {
                setProperties(JSON.parse(raw));
            } catch (e) {
                console.error("Data parsing error", e);
            }
        }
    }, []);

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
    };

    const updateStorage = (newData) => {
        setProperties(newData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    };

    const handlePropertyUpdate = (updatedProperty) => {
        const newData = properties.map(p => p.id === updatedProperty.id ? updatedProperty : p);
        updateStorage(newData);
    };

    const handleLogin = (role) => {
        setCurrentUser(role);
        setCurrentView('dashboard');
        setSelectedPropertyId(null);
    };

    const handleLogout = () => {
        setCurrentUser(null);
    };

    const handleOpenCreate = () => {
        setFormData(initialFormState);
        setEditingId(null);
        setIsFormModalOpen(true);
    };

    const handleOpenEdit = (item) => {
        setFormData({ ...initialFormState, ...item });
        setEditingId(item.id);
        setIsFormModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingId) {
            const updatedProperties = properties.map(p =>
                p.id === editingId ? { ...p, ...formData, id: editingId } : p
            );
            updateStorage(updatedProperties);
            showToast('Pomyślnie zaktualizowano dane');
        } else {
            const newRecord = {
                ...formData,
                id: generateId(),
                createdAt: new Date().toISOString()
            };
            updateStorage([newRecord, ...properties]);
            showToast('Pomyślnie dodano nową nieruchomość');
        }
        setIsFormModalOpen(false);
        setFormData(initialFormState);
        setEditingId(null);
    };

    const initiateDelete = (id) => setDeleteModal({ isOpen: true, id });

    const confirmDelete = () => {
        if (deleteModal.id) {
            updateStorage(properties.filter(p => p.id !== deleteModal.id));
            showToast('Rekord został usunięty', 'delete');
            setDeleteModal({ isOpen: false, id: null });
            if (selectedPropertyId === deleteModal.id) {
                setCurrentView('dashboard');
                setSelectedPropertyId(null);
            }
        }
    };

    const handleInput = (e, section) => {
        const { name, value } = e.target;
        if (section) {
            setFormData(prev => ({ ...prev, [section]: { ...prev[section], [name]: value } }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const openDetails = (id) => {
        setSelectedPropertyId(id);
        setCurrentView('details');
    };

    const goBackToDashboard = () => {
        setSelectedPropertyId(null);
        setCurrentView('dashboard');
    };

    const filteredProperties = useMemo(() => {
        const lowerQuery = searchQuery.toLowerCase();
        return properties.filter(p =>
            p.name.toLowerCase().includes(lowerQuery) ||
            p.address.toLowerCase().includes(lowerQuery) ||
            p.landlord.lastName.toLowerCase().includes(lowerQuery)
        );
    }, [properties, searchQuery]);

    const selectedProperty = useMemo(() =>
            properties.find(p => p.id === selectedPropertyId),
        [properties, selectedPropertyId]);

    if (!currentUser) {
        return <LoginPage onLogin={handleLogin} />;
    }

    if (currentUser === 'tenant') {
        return (
            <>
                <TenantDashboard 
                    properties={properties} 
                    onLogout={handleLogout} 
                    onUpdate={handlePropertyUpdate}
                    showToast={showToast}
                />
                {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            </>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-100">
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center gap-3 cursor-pointer" onClick={goBackToDashboard}>
                            <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-lg shadow-indigo-200">
                                <Home size={20} />
                            </div>
                            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600 tracking-tight">
                                miesz.co
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            {currentView === 'dashboard' && (
                                <div className="hidden md:flex items-center bg-slate-100 rounded-lg px-3 py-2 border border-transparent focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                                    <Search size={18} className="text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Szukaj..."
                                        className="bg-transparent border-none outline-none ml-2 text-sm w-64 placeholder:text-slate-400"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                            )}
                            {currentView === 'dashboard' && (
                                <button
                                    onClick={handleOpenCreate}
                                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-indigo-200 active:scale-95 cursor-pointer"
                                >
                                    <Plus size={18} />
                                    <span className="hidden sm:inline">Nowa nieruchomość</span>
                                </button>
                            )}
                            <button onClick={handleLogout} className="text-slate-500 hover:text-slate-800 ml-2" title="Wyloguj">
                                <LogOut size={20} />
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                {currentView === 'dashboard' && (
                    <>
                        <div className="mb-6 flex justify-between items-end">
                            <div>
                                <h1 className="text-2xl font-bold text-slate-900">Twoje portfolio</h1>
                                <p className="text-slate-500 mt-1">
                                    Zarządzanie {properties.length} {properties.length === 1 ? 'obiektem' : 'obiektami'}
                                </p>
                            </div>
                        </div>

                        {filteredProperties.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                                <div className="bg-slate-50 p-4 rounded-full mb-4">
                                    <Home size={40} className="text-slate-300" />
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900">Brak nieruchomości</h3>
                                <p className="text-slate-500 mb-6 text-center max-w-sm">
                                    {searchQuery ? 'Brak wyników dla podanej frazy.' : 'Twoja lista jest pusta. Dodaj pierwszą nieruchomość, aby rozpocząć zarządzanie.'}
                                </p>
                                {!searchQuery && (
                                    <button onClick={handleOpenCreate} className="text-indigo-600 font-medium hover:text-indigo-800 transition-colors cursor-pointer">
                                        Dodaj pierwszy obiekt &rarr;
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredProperties.map((item) => (
                                    <div key={item.id} className="group bg-white rounded-xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-slate-100 overflow-hidden flex flex-col">
                                        <div className="p-5 flex-1 cursor-pointer" onClick={() => openDetails(item.id)}>
                                            <div className="flex justify-between items-start mb-4">
                                                <div className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(item.contract.expiryDate)}`}>
                                                    {getStatusLabel(item.contract.expiryDate)}
                                                </div>
                                                <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                                                    <button onClick={() => handleOpenEdit(item)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors cursor-pointer" title="Edytuj">
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button onClick={() => initiateDelete(item.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer" title="Usuń">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>

                                            <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-indigo-600 transition-colors">{item.name}</h3>
                                            <p className="text-slate-500 text-sm flex items-center gap-1.5 mb-6">
                                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                                {item.address}
                                            </p>

                                            <div className="space-y-3">
                                                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                                    <div className="bg-white p-2 rounded-full shadow-sm text-indigo-500">
                                                        <User size={16} />
                                                    </div>
                                                    <div className="overflow-hidden">
                                                        <p className="text-sm font-semibold text-slate-900 truncate">
                                                            {item.landlord.firstName} {item.landlord.lastName}
                                                        </p>
                                                        <div className="flex gap-3 text-xs text-slate-500 mt-0.5">
                                                            <span className="flex items-center gap-1 truncate"><Phone size={10} /> {item.landlord.phone}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                                    <div className="bg-white p-2 rounded-full shadow-sm text-violet-500">
                                                        <Calendar size={16} />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-500">Ważność umowy</p>
                                                        <p className="text-sm font-medium text-slate-900 font-mono">
                                                            {item.contract.expiryDate}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div
                                            className="px-5 py-3 bg-indigo-50/30 border-t border-indigo-100 flex justify-between items-center mt-auto cursor-pointer hover:bg-indigo-50/50 transition-colors"
                                            onClick={() => openDetails(item.id)}
                                        >
                                            <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">Zarządzaj rachunkami</span>
                                            <Wallet size={16} className="text-indigo-600" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {currentView === 'details' && selectedProperty && (
                    <div className="animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={goBackToDashboard}
                            className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-medium mb-6 transition-colors cursor-pointer"
                        >
                            <ArrowLeft size={20} />
                            Powrót do listy
                        </button>

                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 border-b border-slate-200 pb-6">
                            <div>
                                <h1 className="text-3xl font-bold text-slate-900 mb-2">{selectedProperty.name}</h1>
                                <p className="text-slate-500 text-lg flex items-center gap-2">
                                    <Home size={18} /> {selectedProperty.address}
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button onClick={() => handleOpenEdit(selectedProperty)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-white hover:shadow-sm transition-all cursor-pointer">
                                    Edytuj dane
                                </button>
                            </div>
                        </div>

                        <PropertyFinancials
                            property={selectedProperty}
                            onUpdate={handlePropertyUpdate}
                            showToast={showToast}
                        />
                    </div>
                )}
            </main>

            <Modal isOpen={isFormModalOpen} onClose={() => setIsFormModalOpen(false)} title={editingId ? "Edytuj nieruchomość" : "Dodaj nową nieruchomość"}>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <div className="border-l-4 border-indigo-500 pl-4 py-1 bg-indigo-50/30 rounded-r">
                            <h4 className="text-sm font-bold uppercase tracking-wider text-indigo-900 mb-2">Dane obiektu</h4>
                            <div className="grid grid-cols-1 gap-4">
                                <input required name="name" value={formData.name} onChange={handleInput} placeholder="Nazwa identyfikacyjna" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                                <input required name="address" value={formData.address} onChange={handleInput} placeholder="Pełny adres" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                        </div>
                        <div className="border-l-4 border-violet-500 pl-4 py-1 bg-violet-50/30 rounded-r">
                            <h4 className="text-sm font-bold uppercase tracking-wider text-violet-900 mb-2">Wynajmujący</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <input required name="firstName" value={formData.landlord.firstName} onChange={(e) => handleInput(e, 'landlord')} placeholder="Imię" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                                <input required name="lastName" value={formData.landlord.lastName} onChange={(e) => handleInput(e, 'landlord')} placeholder="Nazwisko" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                                <input name="phone" value={formData.landlord.phone} onChange={(e) => handleInput(e, 'landlord')} placeholder="Telefon" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                                <input type="email" name="email" value={formData.landlord.email} onChange={(e) => handleInput(e, 'landlord')} placeholder="Email" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                        </div>
                        <div className="border-l-4 border-emerald-500 pl-4 py-1 bg-emerald-50/30 rounded-r">
                            <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-900 mb-2">Umowa</h4>
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Data ważności umowy</label>
                                    <input required type="date" name="expiryDate" value={formData.contract.expiryDate} onChange={(e) => handleInput(e, 'contract')} className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                                </div>
                                <textarea name="conditions" value={formData.contract.conditions} onChange={(e) => handleInput(e, 'contract')} placeholder="Warunki umowy, uwagi, depozyt..." rows="3" className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3 pt-4 border-t border-slate-100">
                        <button type="button" onClick={() => setIsFormModalOpen(false)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">Anuluj</button>
                        <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all transform active:scale-95 cursor-pointer">{editingId ? 'Zaktualizuj' : 'Dodaj obiekt'}</button>
                    </div>
                </form>
            </Modal>

            <ConfirmationModal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ isOpen: false, id: null })} onConfirm={confirmDelete} title="Usuwanie nieruchomości" message="Czy na pewno chcesz usunąć ten obiekt? Ta operacja jest nieodwracalna." />
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
}