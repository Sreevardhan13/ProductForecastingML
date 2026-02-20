import React, { useState, useEffect } from 'react';
import { Layout, Menu, Card, Upload, Button, message, Spin } from 'antd';
import { 
  UploadOutlined, 
  BarChartOutlined, 
  LineChartOutlined,
  DashboardOutlined,
  FileTextOutlined,
  SwapOutlined
} from '@ant-design/icons';
import './App.css';
import Dashboard from './components/Dashboard';
import DataUpload from './components/DataUpload';
import Analytics from './components/Analytics';
import Forecasting from './components/Forecasting';
import DatasetInfo from './components/DatasetInfo';
import DatasetSwitcher from './components/DatasetSwitcher';
import { apiClient } from './services/api';

const { Header, Sider, Content } = Layout;

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [dataUploaded, setDataUploaded] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [currentDataset, setCurrentDataset] = useState('bigbasket');

  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: 'upload',
      icon: <UploadOutlined />,
      label: 'Data Upload',
    },
    {
      key: 'dataset-switcher',
      icon: <SwapOutlined />,
      label: 'Dataset Switcher',
    },
    {
      key: 'dataset-info',
      icon: <FileTextOutlined />,
      label: 'Dataset Info',
    },
    {
      key: 'analytics',
      icon: <BarChartOutlined />,
      label: 'Analytics',
    },
    {
      key: 'forecasting',
      icon: <LineChartOutlined />,
      label: 'Forecasting',
    },
  ];

  const loadAnalytics = async () => {
    try {
      console.log('Loading analytics...');
      setLoading(true);
      const response = await apiClient.get('/analytics');
      console.log('Analytics response:', response.data);
      setAnalytics(response.data);
      setDataUploaded(true);
    } catch (error) {
      console.error('Error loading analytics:', error);
      setDataUploaded(false);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiClient.get('/categories');
      setCategories(response.data);
    } catch (error) {
      console.error('Error loading categories:', error);
      setCategories([]);
    }
  };

  useEffect(() => {
    // Load dataset info and analytics on startup
    const initializeApp = async () => {
      try {
        // First, check available datasets and current dataset
        const datasetsResponse = await apiClient.get('/datasets');
        const datasets = datasetsResponse.data.datasets || {};
        const currentDatasetName = datasetsResponse.data.current || null;
        
        if (currentDatasetName) {
          setCurrentDataset(currentDatasetName);
        }
        
        // If we have loaded datasets, try to load analytics
        if (Object.keys(datasets).length > 0) {
          await loadAnalytics();
          await loadCategories();
        } else {
          // No datasets loaded, that's fine - user can upload or datasets will be loaded on backend startup
          setDataUploaded(false);
          setAnalytics(null);
          setCategories([]);
        }
      } catch (error) {
        console.error('Error initializing app:', error);
        // Try to load analytics anyway in case backend has data
        try {
          await loadAnalytics();
          await loadCategories();
        } catch (analyticsError) {
          // No data available yet
          setDataUploaded(false);
          setAnalytics(null);
          setCategories([]);
        }
      }
    };
    
    initializeApp();
  }, []);

  const handleDataUpload = async (file) => {
    try {
      setLoading(true);
      console.log('Starting upload for file:', file.name, 'Size:', file.size);
      
      const formData = new FormData();
      formData.append('file', file);
      
      console.log('FormData created, sending request...');
      const response = await apiClient.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      console.log('Upload successful:', response.data);
      message.success('Dataset uploaded successfully!');
      setDataUploaded(true);
      
      // Reload analytics and categories
      await loadAnalytics();
      await loadCategories();
      
    } catch (error) {
      console.error('Upload error:', error);
      console.error('Error response:', error.response?.data);
      message.error('Error uploading dataset: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyticsChange = (newAnalytics) => {
    setAnalytics(newAnalytics);
  };

  const handleDatasetChange = async (datasetName, datasetData) => {
    console.log('Handling dataset change to:', datasetName);
    setCurrentDataset(datasetName);
    setDataUploaded(true);
    // Reload analytics and categories for the new dataset
    await loadAnalytics();
    await loadCategories();
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="loading">
          <Spin size="large" />
        </div>
      );
    }

    switch (currentPage) {
      case 'dashboard':
        return <Dashboard analytics={analytics} dataUploaded={dataUploaded} onAnalyticsChange={handleAnalyticsChange} />;
      case 'upload':
        return <DataUpload onUpload={handleDataUpload} loading={loading} />;
      case 'dataset-switcher':
        return <DatasetSwitcher onDatasetChange={handleDatasetChange} currentDataset={currentDataset} />;
      case 'dataset-info':
        return <DatasetInfo />;
      case 'analytics':
        return <Analytics analytics={analytics} dataUploaded={dataUploaded} />;
      case 'forecasting':
        return <Forecasting categories={categories} dataUploaded={dataUploaded} />;
      default:
        return <Dashboard analytics={analytics} dataUploaded={dataUploaded} />;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={250} theme="dark">
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          borderBottom: '1px solid #001529'
        }}>
            <h2 style={{ color: 'white', margin: 0 }}>
              <FileTextOutlined style={{ marginRight: 8 }} />
              Ecommerce Forecasting
            </h2>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[currentPage]}
          items={menuItems}
          onClick={({ key }) => setCurrentPage(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px', 
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          display: 'flex',
          alignItems: 'center'
        }}>
          <h1 style={{ margin: 0, color: '#001529' }}>
            Ecommerce Demand Forecasting ML Platform
          </h1>
        </Header>
        <Content style={{ margin: '24px', background: '#fff', borderRadius: 8 }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
