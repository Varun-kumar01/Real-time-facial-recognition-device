import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import './HolidayManagement.css';

const HolidayManagement = () => {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    dateFrom: '',
    dateTo: '',
    description: ''
  });
  const [weeklyOffs, setWeeklyOffs] = useState({
    monday: { first: false, second: false, third: false, fourth: false, fifth: false },
    tuesday: { first: false, second: false, third: false, fourth: false, fifth: false },
    wednesday: { first: false, second: false, third: false, fourth: false, fifth: false },
    thursday: { first: false, second: false, third: false, fourth: false, fifth: false },
    friday: { first: false, second: false, third: false, fourth: false, fifth: false },
    saturday: { first: true, second: true, third: true, fourth: true, fifth: true },
    sunday: { first: true, second: true, third: true, fourth: true, fifth: true }
  });

  useEffect(() => {
    fetchHolidays();
  }, []);

  const fetchHolidays = async () => {
    try {
      const response = await adminAPI.getHolidays();
      const sortedHolidays = (response.data || []).sort((a, b) => {
        return new Date(a.date_from) - new Date(b.date_from);
      });
      setHolidays(sortedHolidays);
    } catch (error) {
      console.error('Failed to fetch holidays:', error);
      setHolidays([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.dateFrom || !formData.dateTo || !formData.description) {
      alert('Please fill all fields');
      return;
    }

    try {
      await adminAPI.addHoliday({
        date_from: formData.dateFrom,
        date_to: formData.dateTo,
        description: formData.description
      });
      
      alert('Holiday added successfully');
      setFormData({
        dateFrom: '',
        dateTo: '',
        description: ''
      });
      fetchHolidays();
    } catch (error) {
      console.error('Add holiday error:', error);
      alert(error.response?.data?.error || 'Failed to add holiday');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this holiday?')) {
      return;
    }

    try {
      await adminAPI.deleteHoliday(id);
      alert('Holiday deleted successfully');
      fetchHolidays();
    } catch (error) {
      console.error('Delete holiday error:', error);
      alert('Failed to delete holiday');
    }
  };

  const handleWeeklyOffChange = (day, week) => {
    setWeeklyOffs(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [week]: !prev[day][week]
      }
    }));
  };

  const handleSaveWeeklyOffs = async () => {
    try {
      await adminAPI.saveWeeklyOffs(weeklyOffs);
      alert('Weekly offs saved successfully');
    } catch (error) {
      console.error('Save weekly offs error:', error);
      alert('Failed to save weekly offs');
    }
  };

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentHolidays = holidays.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(holidays.length / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  if (loading) {
    return <div className="loading-spinner">Loading holidays...</div>;
  }

  return (
    <div className="holiday-management">
      <div className="page-header">
        <h2>
          <Calendar size={24} style={{ marginRight: '10px', verticalAlign: 'middle' }} />
          Holiday Calendar
        </h2>
      </div>

      <div className="holiday-content">
        <div className="holiday-form-section">
          <h3>Holiday Date</h3>
          <form onSubmit={handleSubmit}>
            <div className="date-range">
              <div className="form-group">
                <label>From:</label>
                <input
                  type="date"
                  value={formData.dateFrom}
                  onChange={(e) => setFormData({...formData, dateFrom: e.target.value})}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>To:</label>
                <input
                  type="date"
                  value={formData.dateTo}
                  onChange={(e) => setFormData({...formData, dateTo: e.target.value})}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Holiday Desc</label>
              <textarea
                placeholder="add desc..."
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows="4"
                className="form-textarea"
              />
            </div>

            <button type="submit" className="btn-save">
              <Plus size={18} />
              Save
            </button>
          </form>
        </div>

        <div className="weekly-off-section">
          <h3>Select Weak Day Off</h3>
          <div className="weekly-table">
            <table>
              <thead>
                <tr>
                  <th>Weak Day</th>
                  <th>First</th>
                  <th>Second</th>
                  <th>Third</th>
                  <th>Fourth</th>
                  <th>Fifth</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(weeklyOffs).map(day => (
                  <tr key={day}>
                    <td>{day.charAt(0).toUpperCase() + day.slice(1)}</td>
                    <td>
                      <input
                        type="checkbox"
                        checked={weeklyOffs[day].first}
                        onChange={() => handleWeeklyOffChange(day, 'first')}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={weeklyOffs[day].second}
                        onChange={() => handleWeeklyOffChange(day, 'second')}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={weeklyOffs[day].third}
                        onChange={() => handleWeeklyOffChange(day, 'third')}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={weeklyOffs[day].fourth}
                        onChange={() => handleWeeklyOffChange(day, 'fourth')}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={weeklyOffs[day].fifth}
                        onChange={() => handleWeeklyOffChange(day, 'fifth')}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn-save" onClick={handleSaveWeeklyOffs}>
            Save
          </button>
        </div>
      </div>

      {/* Holiday List - Separate Section */}
      <div className="holiday-list-container">
        <h2>Recent Holidays</h2>
        
        {holidays.length > 0 ? (
          <>
            <div className="holidays-table">
              <table>
                <thead>
                  <tr>
                    <th>From Date</th>
                    <th>To Date</th>
                    <th>Description</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {currentHolidays.map((holiday) => (
                    <tr key={holiday.id}>
                      <td>{new Date(holiday.date_from).toLocaleDateString()}</td>
                      <td>{new Date(holiday.date_to).toLocaleDateString()}</td>
                      <td>{holiday.description}</td>
                      <td>
                        <button 
                          className="btn-delete-icon"
                          onClick={() => handleDelete(holiday.id)}
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                
                {[...Array(totalPages)].map((_, index) => (
                  <button
                    key={index + 1}
                    className={`pagination-btn ${currentPage === index + 1 ? 'active' : ''}`}
                    onClick={() => handlePageChange(index + 1)}
                  >
                    {index + 1}
                  </button>
                ))}
                
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="no-data">No holidays added yet</p>
        )}
      </div>
    </div>
  );
};

export default HolidayManagement;
