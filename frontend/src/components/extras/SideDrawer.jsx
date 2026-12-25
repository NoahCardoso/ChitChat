
import { Tooltip, Box, Button, Text, Menu, MenuButton, Avatar, MenuList,
	MenuItem, Drawer, useDisclosure, DrawerOverlay, DrawerContent, 
	DrawerHeader, DrawerBody, Input, 
	useToast,
	Spinner
 } from '@chakra-ui/react';
import { BellIcon, ChevronDownIcon, SearchIcon } from "@chakra-ui/icons"
import React, {useState} from 'react'
import {ChatState} from "../../Context/ChatProvider"
import ProfileModal from './ProfileModal';
import { useHistory } from 'react-router-dom';
import axios from "axios";
import ChatLoading from '../ChatLoading';
import UserListItem from '../UserAvatar/UserListItem';
import { getSender } from '../../config/ChatLogics';
import NotificationBadge, { Effect } from "react-notification-badge";

const SideDrawer = () => {
	
	const [search, setSearch] = useState("");
	const [searchResult, setSearchResult] = useState([]);
	const [loading, setLoading] = useState(false);
	const [loadingChat, setLoadingChat] = useState();
	const { isOpen, onOpen, onClose } = useDisclosure();
	const {user, setUser, setSelectedChat, chats, setChats, notification, setNotification} = ChatState();

	const history = useHistory();
	const logoutHandler = async () => {
		try {
			await axios.post("/api/user/logout");
		} catch (err) {
			toast({
				title: "Failed to log out",
				status: "error",
				duration: 5000,
				isClosable: true,
				position: "bottom",
			});
			return;
		}
		localStorage.removeItem("userInfo");
		setSelectedChat();
		setChats([]);
		setNotification([]);
		setUser();
		history.push("/");
	};

	const toast = useToast();

	const handleSearch = async () => {

		if (!search) {
			toast({
				title: "Please Fill all the Fields!",
				status: "warning",
				duration: 5000,
				isClosable: true,
				position: "bottom",
			});
			return;
		}

		try {
			setLoading(true);
			const { data } = await axios.get(`/api/user?search=${encodeURIComponent(search)}`, {
				withCredentials: true,
			});

			setSearchResult(data);
			setLoading(false);
			
			
		} catch(err) {
			toast({
				title: "Error Occurred!",
				description: "Failed to load the Search Results",
				status: "error",
				duration: 5000,
				isClosable: true,
				position: "bottom-left",
			});

		}
	};

	const accessChat = async(userId) => {
    try {
			setLoadingChat(true);

			const { data } = await axios.post(`/api/chat`, {userId}, {
				withCredentials: true, headers: {
				"Content-Type": "application/json",
				},
			});
			
			if(!chats.find((c) => c.id === data.id)){
				setChats([data, ...chats]);
			}



			setSelectedChat(data);
			onClose();
		} catch(err) {
			toast({
				title: "Error Occurred!",
				description: "Error fetching the chat",
				status: "error",
				duration: 5000,
				isClosable: true,
				position: "bottom-left",
			});
		} finally {
			setLoadingChat(false);
		}
	};
  return (<div>
	<Box
		display="flex"
		justifyContent="space-between"
		alignItems="center"
		bg="white"
		w="100%"
		p="5px 10px 5px 10px"
		borderWidth="5px"
	>
		<Tooltip label="Search Users to chat" hasArrow placement="bottom-end">
			<Button variant="ghost" onClick={onOpen}>
				<SearchIcon/>
				<Text display={{base: "none",md: "flex"}} px="4"> Search User </Text>
			</Button>
		</Tooltip>

		<Text fontSize="2xl" fontFamily="Work sans">
			ChitChat
		</Text>
		
		<div>
			<Menu>
				<MenuButton p={1}>
					<NotificationBadge
						count={notification.length}
						effect={Effect.SCALE}
					/>
					<BellIcon fontSize="2xl" m={1}/>
				</MenuButton>
				<MenuList pl={2}>
					{!notification.length && "No New Messages"}
					{notification.map(note => (
						<MenuItem key={note.id} onClick={() => {
							setSelectedChat(note.chat);
							setNotification(notification.filter(n => n !== note));
						}}>
							{note.chat.isgroupchat
							? `New Message in ${note.chat.chatname}`
							: `New Message from ${getSender(user,note.chat.users)}`}
						</MenuItem>
					))}
				</MenuList>
			</Menu>
			<Menu>
				<MenuButton as={Button} rightIcon={<ChevronDownIcon/>}>
					<Avatar size="sm" cursor="pointer" name={user.name} src={user.pic}/>
				</MenuButton>
				<MenuList>
					<ProfileModal user={user}>
						<MenuItem>My Profile</MenuItem>
					</ProfileModal>
					<MenuItem onClick={logoutHandler}>Logout</MenuItem>
				</MenuList>
			</Menu>
		</div>
	</Box>

	<Drawer placement='left' onClose={onClose} isOpen={isOpen}>
		<DrawerOverlay />
		<DrawerContent>
			<DrawerHeader borderBottomWidth="1px">Search Users</DrawerHeader>
			<DrawerBody>
				<Box display="flex" pb={2}>
					<Input placeholder="Search by name or email" mr={2} value={search} onChange={(e) => setSearch(e.target.value)}/>
					<Button onClick={handleSearch}>Go</Button>
				</Box>
				{loading ? (<ChatLoading/>): (searchResult?.map(user => (<UserListItem key={user.id} user={user} handleFunction={() => accessChat(user.id)}/>)))}
				{loadingChat && <Spinner ml="auto" display="flex"/>}
			</DrawerBody>
		</DrawerContent>
	</Drawer>
  </div>);
}

export default SideDrawer;