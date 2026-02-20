import React, { useState, useEffect } from 'react';
import { Card, Select, Button, message, Spin, Typography, Row, Col, Statistic, Tag } from 'antd';
import { SwapOutlined, DatabaseOutlined, BarChartOutlined } from '@ant-design/icons';
import { apiClient } from '../services/api';

const { Title, Text } = Typography;
const { Option } = Select;

const DatasetSwitcher = ({ onDatasetChange, currentDataset }) => {
  const [datasets, setDatasets] = useState({});
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    loadAvailableDatasets();
  }, []);

  const loadAvailableDatasets = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/datasets');
      setDatasets(response.data.datasets);
    } catch (error) {
      console.error('Error loading datasets:', error);
      message.error('Failed to load available datasets');
    } finally {
      setLoading(false);
    }
  };

  const handleDatasetSwitch = async (datasetName) => {
    if (datasetName === currentDataset) {
      message.info('This dataset is already active');
      return;
    }

    try {
      setSwitching(true);
      const response = await apiClient.post(`/switch-dataset/${datasetName}`);
      message.success(response.data.message);
      
      // Notify parent component
      if (onDatasetChange) {
        onDatasetChange(datasetName, response.data);
      }
      
      // Reload datasets to update current status
      await loadAvailableDatasets();
    } catch (error) {
      console.error('Error switching dataset:', error);
      message.error('Failed to switch dataset: ' + (error.response?.data?.detail || error.message));
    } finally {
      setSwitching(false);
    }
  };

  const getDatasetIcon = (datasetName) => {
    switch (datasetName) {
      case 'bigbasket':
        return '🛒';
      case 'flipkart':
        return '🛍️';
      default:
        return '📊';
    }
  };

  const getDatasetDescription = (datasetName) => {
    switch (datasetName) {
      case 'bigbasket':
        return 'Grocery & household products with detailed categories and pricing';
      case 'flipkart':
        return 'E-commerce products across multiple categories with ratings and specifications';
      default:
        return 'Product dataset for demand forecasting';
    }
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Spin size="large" />
          <p>Loading available datasets...</p>
        </div>
      </Card>
    );
  }

  const datasetEntries = Object.entries(datasets);

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2} style={{ marginBottom: '24px', color: '#001529' }}>
        <DatabaseOutlined style={{ marginRight: '8px' }} />
        Dataset Management
      </Title>

      <Row gutter={[16, 16]}>
        {datasetEntries.map(([key, dataset]) => (
          <Col xs={24} md={12} key={key}>
            <Card
              hoverable
              style={{
                border: dataset.is_current ? '2px solid #1890ff' : '1px solid #d9d9d9',
                background: dataset.is_current ? '#f6ffed' : '#fff'
              }}
              actions={[
                <Button
                  key="switch"
                  type={dataset.is_current ? "default" : "primary"}
                  icon={<SwapOutlined />}
                  loading={switching}
                  disabled={dataset.is_current}
                  onClick={() => handleDatasetSwitch(key)}
                  style={{ width: '100%' }}
                >
                  {dataset.is_current ? 'Current Dataset' : 'Switch to ' + dataset.name}
                </Button>
              ]}
            >
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <div style={{ fontSize: '48px', marginBottom: '8px' }}>
                  {getDatasetIcon(key)}
                </div>
                <Title level={4} style={{ margin: 0 }}>
                  {dataset.name} Analysis
                  {dataset.is_current && <Tag color="blue" style={{ marginLeft: '8px' }}>Active</Tag>}
                </Title>
                <Text type="secondary">{getDatasetDescription(key)}</Text>
              </div>

              <Row gutter={[8, 8]}>
                <Col span={12}>
                  <Statistic
                    title="Products"
                    value={dataset.size}
                    prefix={<BarChartOutlined />}
                    valueStyle={{ fontSize: '18px' }}
                  />
                </Col>
                <Col span={12}>
                  <Statistic
                    title="Categories"
                    value={dataset.categories.length}
                    prefix="📂"
                    valueStyle={{ fontSize: '18px' }}
                  />
                </Col>
              </Row>

              <div style={{ marginTop: '16px' }}>
                <Text strong>Sample Categories:</Text>
                <div style={{ marginTop: '8px' }}>
                  {dataset.categories.slice(0, 5).map((category, index) => (
                    <Tag key={index} style={{ margin: '2px' }}>
                      {category}
                    </Tag>
                  ))}
                  {dataset.categories.length > 5 && (
                    <Tag>+{dataset.categories.length - 5} more</Tag>
                  )}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {datasetEntries.length === 0 && (
        <Card>
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <DatabaseOutlined style={{ fontSize: '48px', color: '#d9d9d9', marginBottom: '16px' }} />
            <Title level={4} type="secondary">No Datasets Available</Title>
            <Text type="secondary">
              Please ensure both BigBasket and Flipkart datasets are properly loaded.
            </Text>
          </div>
        </Card>
      )}

      <Card title="Dataset Information" style={{ marginTop: '24px' }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
              <Title level={5}>🛒 BigBasket Dataset</Title>
              <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                <li>Grocery and household products</li>
                <li>Detailed category hierarchy</li>
                <li>Price and rating information</li>
                <li>Product descriptions and specifications</li>
              </ul>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
              <Title level={5}>🛍️ Flipkart Dataset</Title>
              <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                <li>E-commerce products across categories</li>
                <li>Product specifications and ratings</li>
                <li>Retail and discounted pricing</li>
                <li>Brand and category information</li>
              </ul>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default DatasetSwitcher;

