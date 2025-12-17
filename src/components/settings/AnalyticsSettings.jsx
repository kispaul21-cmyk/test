import { CustomSelect } from '../common';

const AnalyticsSettings = ({ analyticsPeriod, setAnalyticsPeriod }) => (
    <div className="space-y-6">
        <div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Настройки аналитики</h2>
            <p className="text-sm text-gray-500">Управление отображением аналитических данных</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
            {/* Period */}
            <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">Период по умолчанию</label>
                <CustomSelect
                    value={analyticsPeriod}
                    onChange={setAnalyticsPeriod}
                    options={[
                        { value: 'week', label: 'Неделя' },
                        { value: 'month', label: 'Месяц' },
                        { value: 'quarter', label: 'Квартал' },
                        { value: 'year', label: 'Год' }
                    ]}
                    className="w-full"
                />
            </div>
        </div>
    </div>
);

export default AnalyticsSettings;
