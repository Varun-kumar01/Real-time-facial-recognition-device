import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { Building2, Plus, X, Users } from 'lucide-react';
import './DepartmentManagement.css';

const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEmployeesModal, setShowEmployeesModal] = useState(false);
  const [departmentName, setDepartmentName] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [departmentEmployees, setDepartmentEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await adminAPI.getDepartments();
      setDepartments(response.data);
    } catch (error) {
      toast.error('Failed to fetch departments');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!departmentName.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      await adminAPI.addDepartment({ departmentname: departmentName });
      toast.success('Department added successfully');
      setDepartmentName('');
      setShowModal(false);
      fetchDepartments();
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to add department';
      toast.error(message);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setDepartmentName('');
  };

  const handleDepartmentClick = async (department) => {
    setSelectedDepartment(department);
    setShowEmployeesModal(true);
    setLoadingEmployees(true);
    
    try {
      const response = await adminAPI.getEmployees();
      // Filter by department_id (FK) or department (VARCHAR name)
      const filtered = response.data.filter(emp => 
        emp.department_id === department.id || 
        emp.department === department.departmentname
      );
      setDepartmentEmployees(filtered);
    } catch (error) {
      toast.error('Failed to fetch employees');
      setDepartmentEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handleCloseEmployeesModal = () => {
    setShowEmployeesModal(false);
    setSelectedDepartment(null);
    setDepartmentEmployees([]);
  };

  if (loading) {
    return <div className="loading-spinner">Loading departments...</div>;
  }

  return (
    <div className="department-management">
      <div className="page-header">
        <h2>Department Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
        >
          <Plus size={20} />
          Add Department
        </button>
      </div>

      <div className="departments-grid">
        {departments.map((department) => (
          <div 
            key={department.id} 
            className="department-card"
            onClick={() => handleDepartmentClick(department)}
            style={{ cursor: 'pointer' }}
          >
            <div className="department-icon">
              <Building2 size={24} />
            </div>
            <div className="department-info">
              <h3>{department.departmentname}</h3>
              <p>Created: {new Date(department.created_date).toLocaleDateString()}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Add New Department</h3>
              <button className="close-btn" onClick={handleCloseModal}>×</button>
            </div>
            
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>Department Name</label>
                <input
                  type="text"
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  placeholder="Enter department name"
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Employees Modal */}
      {showEmployeesModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '900px' }}>
            <div className="modal-header">
              <h3>
                <Users size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Employees in {selectedDepartment?.departmentname}
              </h3>
              <button className="close-btn" onClick={handleCloseEmployeesModal}>×</button>
            </div>
            
            <div className="modal-form" style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {loadingEmployees ? (
                <div className="loading-spinner">Loading employees...</div>
              ) : departmentEmployees.length > 0 ? (
                <div className="employees-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Role</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departmentEmployees.map((employee) => {
                        const employeeId = employee.employeeid || employee.person_id || employee.enroll_id || employee.id;
                        const status = employee.status || (employee.statusflag ? 'active' : 'inactive');
                        const employeeName = employee.person_name || employee.name || 'N/A';
                        const department = employee.departmentname || employee.department || 'N/A';
                        const role = employee.rolename || employee.role || 'N/A';
                        
                        return (
                          <tr key={employeeId}>
                            <td>{employeeName}</td>
                            <td>{employee.email || 'N/A'}</td>
                            <td>{department}</td>
                            <td>{role}</td>
                            <td>
                              <span className={`status ${status === 'active' ? 'active' : 'inactive'}`}>
                                {status === 'active' ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: '#7f8c8d' }}>
                  <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                  <p>No employees found in this department</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DepartmentManagement;