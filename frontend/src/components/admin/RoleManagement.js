import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { UserPlus, Plus, Users } from 'lucide-react';
import './DepartmentManagement.css';

const RoleManagement = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEmployeesModal, setShowEmployeesModal] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [selectedRole, setSelectedRole] = useState(null);
  const [roleEmployees, setRoleEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const response = await adminAPI.getRoles();
      setRoles(response.data);
    } catch (error) {
      toast.error('Failed to fetch roles');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!roleName.trim()) {
      toast.error('Role name is required');
      return;
    }

    try {
      await adminAPI.addRole({ rolename: roleName });
      toast.success('Role added successfully');
      setRoleName('');
      setShowModal(false);
      fetchRoles();
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to add role';
      toast.error(message);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setRoleName('');
  };

  const handleRoleClick = async (role) => {
    setSelectedRole(role);
    setShowEmployeesModal(true);
    setLoadingEmployees(true);
    
    try {
      const response = await adminAPI.getEmployees();
      // Filter by role_id (FK) or role (VARCHAR name)
      const filtered = response.data.filter(emp => 
        emp.role_id === role.id || 
        emp.role === role.rolename ||
        emp.rolename === role.rolename
      );
      setRoleEmployees(filtered);
    } catch (error) {
      toast.error('Failed to fetch employees');
      setRoleEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handleCloseEmployeesModal = () => {
    setShowEmployeesModal(false);
    setSelectedRole(null);
    setRoleEmployees([]);
  };

  if (loading) {
    return <div className="loading-spinner">Loading roles...</div>;
  }

  return (
    <div className="role-management department-management">
      <div className="page-header">
        <h2>Role Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
        >
          <Plus size={20} />
          Add Role
        </button>
      </div>

      <div className="roles-grid departments-grid">
        {roles.map((role) => (
          <div 
            key={role.id} 
            className="role-card department-card"
            onClick={() => handleRoleClick(role)}
            style={{ cursor: 'pointer' }}
          >
            <div className="role-icon department-icon">
              <UserPlus size={24} />
            </div>
            <div className="role-info department-info">
              <h3>{role.rolename}</h3>
              <p>Created: {new Date(role.created_date).toLocaleDateString()}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Add New Role</h3>
              <button className="close-btn" onClick={handleCloseModal}>×</button>
            </div>
            
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>Role Name</label>
                <input
                  type="text"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="Enter role name"
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Role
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
                Employees with {selectedRole?.rolename} Role
              </h3>
              <button className="close-btn" onClick={handleCloseEmployeesModal}>×</button>
            </div>
            
            <div className="modal-form" style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {loadingEmployees ? (
                <div className="loading-spinner">Loading employees...</div>
              ) : roleEmployees.length > 0 ? (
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
                      {roleEmployees.map((employee) => {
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
                  <p>No employees found with this role</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleManagement;